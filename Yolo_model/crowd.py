import sys
from PyQt5.QtWidgets import *
from PyQt5.QtCore import *
from PyQt5.QtGui import *
from ultralytics import YOLO
import cv2
import time
import torch
import pandas as pd
from datetime import datetime, timedelta
import os
import numpy as np
from enum import Enum
import atexit
import matplotlib.pyplot as plt
from matplotlib.backends.backend_qt5agg import FigureCanvasQTAgg as FigureCanvas
from matplotlib.figure import Figure
import matplotlib.dates as mdates
import threading
import queue
from collections import defaultdict

class DetectionStatus(Enum):
    STOPPED = "Stopped"
    RUNNING = "Running"
    ERROR = "Error"

class ObjectTracker:
    """
    Tracks objects with IDs and handles occlusion tolerance.
    Stable count + no fake new IDs + proper occlusion behavior.
    """
    def __init__(self, grace_period_seconds=1.2, iou_threshold=0.4):
        self.tracked_objects = {}
        self.next_id = 1
        self.grace_period = timedelta(seconds=grace_period_seconds)
        self.iou_threshold = iou_threshold
        self.pending_detections = {}   # ✅ FIX 1: Added properly
        
    def calculate_iou(self, box1, box2):
        x1_min, y1_min, x1_max, y1_max = box1
        x2_min, y2_min, x2_max, y2_max = box2
        
        inter_x_min = max(x1_min, x2_min)
        inter_y_min = max(y1_min, y2_min)
        inter_x_max = min(x1_max, x2_max)
        inter_y_max = min(y1_max, y2_max)
        
        if inter_x_max < inter_x_min or inter_y_max < inter_y_min:
            return 0.0
        
        inter_area = (inter_x_max - inter_x_min) * (inter_y_max - inter_y_min)
        box1_area = (x1_max - x1_min) * (y1_max - y1_min)
        box2_area = (x2_max - x2_min) * (y2_max - y2_min)
        
        return inter_area / (box1_area + box2_area - inter_area + 1e-6)
    
    def update(self, detected_boxes, current_time):
        matched_ids = set()
        unmatched_boxes = []
        updated_objects = {}
        
        # ✅ FIRST: NORMAL MATCHING
        for box in detected_boxes:
            best_match_id = None
            best_iou = self.iou_threshold
            
            for obj_id, obj_data in self.tracked_objects.items():
                if obj_id in matched_ids:
                    continue

                if obj_data['occluded']:
                    if current_time - obj_data['last_seen'] > self.grace_period / 2:
                        continue

                old_x1, old_y1, old_x2, old_y2 = obj_data['bbox']
                cx_old = (old_x1 + old_x2) // 2
                cy_old = (old_y1 + old_y2) // 2
                cx_new = (box[0] + box[2]) // 2
                cy_new = (box[1] + box[3]) // 2

                distance = np.sqrt((cx_new - cx_old)**2 + (cy_new - cy_old)**2)

                old_area = (old_x2 - old_x1) * (old_y2 - old_y1)
                new_area = (box[2] - box[0]) * (box[3] - box[1])
                area_ratio = new_area / (old_area + 1e-6)

                if area_ratio < 0.4 or area_ratio > 2.5:
                    continue

                iou = self.calculate_iou(box, obj_data['bbox'])

                if iou > best_iou and distance < 120:
                    best_iou = iou
                    best_match_id = obj_id
            
            if best_match_id is not None:
                self.tracked_objects[best_match_id]['bbox'] = box
                self.tracked_objects[best_match_id]['last_seen'] = current_time
                self.tracked_objects[best_match_id]['occluded'] = False

                updated_objects[best_match_id] = {
                    'bbox': box,
                    'occluded': False,
                    'new': False
                }

                matched_ids.add(best_match_id)
            else:
                unmatched_boxes.append(box)
        
        # ✅ SECOND: SMART HANDLING OF UNMATCHED BOXES
        for box in unmatched_boxes:
            cx_new = (box[0] + box[2]) // 2
            cy_new = (box[1] + box[3]) // 2

            restored = False

            # ✅ REVIVE OCCLUDED OBJECT
            for obj_id, obj_data in self.tracked_objects.items():
                if obj_data['occluded']:
                    old_x1, old_y1, old_x2, old_y2 = obj_data['bbox']
                    cx_old = (old_x1 + old_x2) // 2
                    cy_old = (old_y1 + old_y2) // 2

                    distance = np.sqrt((cx_new - cx_old)**2 + (cy_new - cy_old)**2)

                    if distance < 120:
                        self.tracked_objects[obj_id]['bbox'] = box
                        self.tracked_objects[obj_id]['last_seen'] = current_time
                        self.tracked_objects[obj_id]['occluded'] = False

                        updated_objects[obj_id] = {
                            'bbox': box,
                            'occluded': False,
                            'new': False
                        }

                        restored = True
                        break

            if restored:
                continue

            # ✅ VERIFY TRUE NEW PERSON (ANTI FAKE IDS)
            key = (cx_new // 20, cy_new // 20)

            self.pending_detections[key] = self.pending_detections.get(key, 0) + 1

            if self.pending_detections[key] < 3:
                continue

            # ✅ NOW CREATE NEW ID (CONFIRMED)
            new_id = self.next_id
            self.next_id += 1

            self.tracked_objects[new_id] = {
                'bbox': box,
                'last_seen': current_time,
                'occluded': False
            }

            updated_objects[new_id] = {
                'bbox': box,
                'occluded': False,
                'new': True
            }

            del self.pending_detections[key]
        
        # ✅ OCCLUSION & CLEANUP
        ids_to_remove = []
        for obj_id, obj_data in self.tracked_objects.items():
            if obj_id not in matched_ids and obj_id not in updated_objects:
                time_since_seen = current_time - obj_data['last_seen']
                
                if time_since_seen <= self.grace_period:
                    obj_data['occluded'] = True

                    updated_objects[obj_id] = {
                        'bbox': obj_data['bbox'],
                        'occluded': True,
                        'new': False
                    }
                else:
                    ids_to_remove.append(obj_id)
        
        for obj_id in ids_to_remove:
            del self.tracked_objects[obj_id]
        
        return updated_objects

    def get_active_count(self):
        return len(self.tracked_objects)
    
    def get_visible_count(self):
        return sum(1 for obj in self.tracked_objects.values() if not obj['occluded'])
    
    def get_occluded_count(self):
        return sum(1 for obj in self.tracked_objects.values() if obj['occluded'])
    
    def reset(self):
        self.tracked_objects = {}
        self.pending_detections = {}
        self.next_id = 1


class VideoThread(QThread):
    frame_ready = pyqtSignal(np.ndarray)
    stats_ready = pyqtSignal(dict)
    error_occurred = pyqtSignal(str)
    tracking_info = pyqtSignal(dict)

    def __init__(self, model, stream_url, csv_filename, grace_period=2.0):
        super().__init__()
        self.model = model
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.stream_url = stream_url
        self.csv_filename = csv_filename
        self.running = False
        self.cap = None
        self.tracker = ObjectTracker(grace_period_seconds=grace_period)

    def run(self):
        try:
            self.cap = cv2.VideoCapture(self.stream_url)
            self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)  # ✅ Zero-latency buffer

            
            # Set video properties
            IMAGE_WIDTH = 1280
            IMAGE_HEIGHT = 720
            self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, IMAGE_WIDTH)
            self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, IMAGE_HEIGHT)
            
            if not self.cap.isOpened():
                raise Exception(f"Could not open video stream: {self.stream_url}")
            
            prev_time = 0
            
            while self.running:
                ret, frame = self.cap.read()
                if not ret or frame is None:
                    break
                
                # Resize frame
                frame = cv2.resize(frame, (IMAGE_WIDTH, IMAGE_HEIGHT))
                
                # --------- IMPROVED YOLO INFERENCE BLOCK (DETECTION QUALITY) ----------
                detected_boxes = []
                try:
                    # No gradient needed – faster & lighter
                    with torch.no_grad():
                        # Focus only on 'person' class (class 0 in COCO)
                        results = self.model.predict(
                            frame,
                            conf=0.45,
                            imgsz=416,          # ✅ Smaller image = faster inference
                            classes=[0],
                            device=self.device,           # ✅ Force GPU
                            half=False,          # ✅ FP16 inference (2x faster on NVIDIA)
                            verbose=False
                        )

                    
                    for r in results:
                        boxes = r.boxes
                        if boxes is None or len(boxes) == 0:
                            continue

                        # xyxy and cls as numpy arrays (more robust than looping box objects directly)
                        xyxy = boxes.xyxy.cpu().numpy().astype(int)
                        # cls = boxes.cls.cpu().numpy().astype(int)  # we already restricted to class 0

                        for x1, y1, x2, y2 in xyxy:
                            # Basic sanity check for bbox
                            if x2 > x1 and y2 > y1:
                                detected_boxes.append([x1, y1, x2, y2])
                except Exception as e:
                    # If detection fails, report error but don't crash thread
                    print(f"YOLO detection error: {e}")
                    self.error_occurred.emit(f"YOLO detection error: {e}")
                    detected_boxes = []
                # ----------------------------------------------------------------------
                
                # Update tracker with detected boxes
                current_time = datetime.now()
                tracked_objects = self.tracker.update(detected_boxes, current_time)
                
                # Get counts
                total_count = self.tracker.get_active_count()
                visible_count = self.tracker.get_visible_count()
                occluded_count = self.tracker.get_occluded_count()
                
                # Draw tracked objects on frame
                for obj_id, obj_data in tracked_objects.items():
                    x1, y1, x2, y2 = obj_data['bbox']
                    is_occluded = obj_data['occluded']
                    is_new = obj_data['new']
                    
                    # Choose color based on state
                    if is_occluded:
                        color = (0, 165, 255)  # Orange for occluded
                        status = "OCCLUDED"
                    elif is_new:
                        color = (255, 255, 0)  # Cyan for new
                        status = "NEW"
                    else:
                        color = (0, 255, 0)  # Green for tracked
                        status = "TRACKED"
                    
                    # Blur head region (top 25% of person box)
                    head_y2 = y1 + int((y2 - y1) * 0.25)
                    if head_y2 > y1 and x2 > x1:
                        head_roi = frame[y1:head_y2, x1:x2]
                        if head_roi.size > 0:
                            head_roi = cv2.GaussianBlur(head_roi, (35, 35), 30)
                            frame[y1:head_y2, x1:x2] = head_roi
                    
                    # Draw bounding box (thicker for occluded)
                    thickness = 3 if is_occluded else 2
                    cv2.rectangle(frame, (x1, y1), (x2, y2), color, thickness)
                    
                    # Draw ID label with background
                    label = f"ID:{obj_id} {status}"
                    label_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 2)
                    cv2.rectangle(frame, (x1, y1 - label_size[1] - 10), 
                                (x1 + label_size[0], y1), color, -1)
                    cv2.putText(frame, label, (x1, y1 - 5),
                              cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 2)
                
                # Calculate metrics
                frame_area = frame.shape[0] * frame.shape[1]
                density = total_count / (frame_area / 1e5) if frame_area > 0 else 0.0
                
                # Calculate FPS
                curr_time = time.time()
                fps = 1 / (curr_time - prev_time) if prev_time > 0 else 0
                prev_time = curr_time
                
                # Add overlays to frame
                cv2.putText(frame, f"Total: {total_count} (V:{visible_count} O:{occluded_count})", 
                           (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 3)
                cv2.putText(frame, f"Density: {density:.2f}", (20, 80),
                           cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 0, 0), 3)
                cv2.putText(frame, f"FPS: {fps:.2f}", (20, 120),
                           cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 3)
                
                # Add legend
                legend_y = frame.shape[0] - 100
                cv2.putText(frame, "Legend:", (20, legend_y),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
                cv2.rectangle(frame, (20, legend_y + 10), (40, legend_y + 30), (0, 255, 0), -1)
                cv2.putText(frame, "Tracked", (50, legend_y + 27),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
                cv2.rectangle(frame, (150, legend_y + 10), (170, legend_y + 30), (0, 165, 255), -1)
                cv2.putText(frame, "Occluded", (180, legend_y + 27),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
                cv2.rectangle(frame, (300, legend_y + 10), (320, legend_y + 30), (255, 255, 0), -1)
                cv2.putText(frame, "New", (330, legend_y + 27),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
                
                # Add timestamp
                timestamp = current_time.strftime("%Y-%m-%d %H:%M:%S")
                cv2.putText(frame, timestamp, (frame.shape[1] - 300, 30),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                
                # Emit signals
                self.frame_ready.emit(frame)
                stats = {
                    'count': total_count,
                    'visible_count': visible_count,
                    'occluded_count': occluded_count,
                    'density': round(density, 2),
                    'fps': round(fps, 2),
                    'timestamp': timestamp
                }
                self.stats_ready.emit(stats)
                
                # Emit tracking info
                tracking_data = {
                    'total_tracked': len(tracked_objects),
                    'new_objects': sum(1 for obj in tracked_objects.values() if obj['new']),
                    'occluded_objects': occluded_count
                }
                self.tracking_info.emit(tracking_data)
                
                # Save data to CSV
                self.save_data_point(total_count, visible_count, occluded_count, density, fps)
                
                self.msleep(10)  # ~30 FPS
                
        except Exception as e:
            self.error_occurred.emit(str(e))
        finally:
            if self.cap:
                self.cap.release()

    def save_data_point(self, total_count, visible_count, occluded_count, density, fps):
        try:
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            new_data = pd.DataFrame({
                'timestamp': [timestamp],
                'total_count': [total_count],
                'visible_count': [visible_count],
                'occluded_count': [occluded_count],
                'density': [density],
                'fps': [fps]
            })
            
            if os.path.exists(self.csv_filename):
                new_data.to_csv(self.csv_filename, mode='a', header=False, index=False)
            else:
                new_data.to_csv(self.csv_filename, mode='w', header=True, index=False)
        except Exception as e:
            print(f"Error saving data: {e}")

    def stop(self):
        self.running = False
        if self.cap:
            self.cap.release()

class MatplotlibWidget(FigureCanvas):
    def __init__(self, parent=None, width=12, height=8, dpi=100):
        self.fig = Figure(figsize=(width, height), dpi=dpi, facecolor='#2b2b2b')
        super().__init__(self.fig)
        self.setParent(parent)
        
        # Set up subplots (2x2 grid)
        self.axes = self.fig.subplots(2, 2)
        self.fig.tight_layout(pad=3.0)
        
        # Configure dark theme
        plt.style.use('dark_background')
        for ax in self.axes.flatten():
            ax.set_facecolor('#1e1e1e')
            ax.tick_params(colors='white')
            ax.spines['bottom'].set_color('white')
            ax.spines['top'].set_color('white')
            ax.spines['right'].set_color('white')
            ax.spines['left'].set_color('white')

    def update_plots(self, csv_filename):
        try:
            if not os.path.exists(csv_filename):
                return
            
            df = pd.read_csv(csv_filename)
            if df.empty:
                return
            
            df['timestamp'] = pd.to_datetime(df['timestamp'])
            
            # Get last 100 points for better performance
            if len(df) > 100:
                df = df.tail(100)
            
            # Clear all axes
            for ax in self.axes.flatten():
                ax.clear()
                ax.set_facecolor('#1e1e1e')
            
            # Plot 1: Total, Visible, and Occluded counts over time
            self.axes[0, 0].plot(df['timestamp'], df['total_count'], 'g-', 
                                linewidth=2, marker='o', markersize=3, label='Total')
            self.axes[0, 0].plot(df['timestamp'], df['visible_count'], 'b-', 
                                linewidth=2, marker='s', markersize=3, label='Visible')
            self.axes[0, 0].plot(df['timestamp'], df['occluded_count'], 'orange', 
                                linewidth=2, marker='^', markersize=3, label='Occluded')
            self.axes[0, 0].set_title('People Count Over Time', color='white', fontsize=10)
            self.axes[0, 0].set_ylabel('Count', color='white')
            self.axes[0, 0].tick_params(colors='white', labelsize=8)
            self.axes[0, 0].legend(loc='upper right', fontsize=8)
            self.axes[0, 0].grid(True, alpha=0.3)
            
            # Plot 2: Density over time
            self.axes[0, 1].plot(df['timestamp'], df['density'], 'b-', 
                                linewidth=2, marker='s', markersize=3)
            self.axes[0, 1].set_title('Density Over Time', color='white', fontsize=10)
            self.axes[0, 1].set_ylabel('Density', color='white')
            self.axes[0, 1].tick_params(colors='white', labelsize=8)
            self.axes[0, 1].grid(True, alpha=0.3)
            
            # Plot 3: FPS over time
            self.axes[1, 0].plot(df['timestamp'], df['fps'], 'r-', 
                                linewidth=2, marker='^', markersize=3)
            self.axes[1, 0].set_title('FPS Over Time', color='white', fontsize=10)
            self.axes[1, 0].set_ylabel('FPS', color='white')
            self.axes[1, 0].set_xlabel('Time', color='white')
            self.axes[1, 0].tick_params(colors='white', labelsize=8)
            self.axes[1, 0].grid(True, alpha=0.3)
            
            # Plot 4: Occlusion rate (percentage of occluded vs total)
            occlusion_rate = (df['occluded_count'] / df['total_count'] * 100).replace([np.inf, -np.inf], 0).fillna(0)
            self.axes[1, 1].plot(df['timestamp'], occlusion_rate, 'orange', 
                                linewidth=2, marker='o', markersize=3)
            self.axes[1, 1].set_title('Occlusion Rate (%)', color='white', fontsize=10)
            self.axes[1, 1].set_xlabel('Time', color='white')
            self.axes[1, 1].set_ylabel('Occlusion %', color='white')
            self.axes[1, 1].tick_params(colors='white', labelsize=8)
            self.axes[1, 1].grid(True, alpha=0.3)
            
            # Format time axes
            for ax in self.axes.flatten():
                ax.tick_params(axis='x', rotation=45, labelsize=6)
            
            self.fig.tight_layout()
            self.draw()
            
        except Exception as e:
            print(f"Error updating plots: {e}")

class CrowdDetectionDashboard(QMainWindow):
    def __init__(self): 
        super().__init__()
        self.model = None
        self.video_thread = None
        self.stream_url = "http://10.14.66.119:8080/video"
        self.csv_filename = "crowd_data_tracking.csv"
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.grace_period = 2.0  # Default grace period in seconds
        
        # Initialize model
        self.initialize_model()
        
        # Setup UI
        self.init_ui()
        
        # Setup timer for plot updates
        self.plot_timer = QTimer()
        self.plot_timer.timeout.connect(self.update_plots)
        self.plot_timer.start(2000)  # Update every 2 seconds
        
        # Setup cleanup
        atexit.register(self.cleanup)

    def initialize_model(self):
        try:
            print("Loading YOLO model...")
            self.model = YOLO("yolov8s.pt")
            self.model.to(self.device)
            # Optional: small optimizations, doesn't change functionality
            try:
                self.model.fuse()
            except Exception:
                pass
            print(f"Model loaded successfully on {self.device}")
        except Exception as e:
            QMessageBox.critical(self, "Error", f"Failed to load YOLO model: {str(e)}")

    def init_ui(self):
        self.setWindowTitle("Crowd Detection Dashboard with Object Tracking")
        self.setGeometry(100, 100, 1600, 1000)
        self.setStyleSheet("""
            QMainWindow {
                background-color: #2b2b2b;
                color: white;
            }
            QPushButton {
                background-color: #4CAF50;
                border: none;
                color: white;
                padding: 10px 20px;
                font-size: 14px;
                font-weight: bold;
                border-radius: 5px;
                margin: 5px;
            }
            QPushButton:hover {
                background-color: #45a049;
            }
            QPushButton:pressed {
                background-color: #3d8b40;
            }
            QPushButton:disabled {
                background-color: #666;
            }
            QLabel {
                color: white;
                font-size: 14px;
            }
            QLineEdit, QDoubleSpinBox {
                background-color: #3b3b3b;
                border: 2px solid #555;
                color: white;
                padding: 5px;
                font-size: 12px;
            }
            QTextEdit {
                background-color: #1e1e1e;
                border: 2px solid #555;
                color: #00ff00;
                font-family: 'Courier New';
                font-size: 10px;
            }
            QTabWidget::pane {
                border: 2px solid #555;
                background-color: #3b3b3b;
            }
            QTabBar::tab {
                background-color: #2b2b2b;
                color: white;
                padding: 10px 15px;
                margin: 2px;
            }
            QTabBar::tab:selected {
                background-color: #4CAF50;
            }
            QGroupBox {
                border: 2px solid #555;
                border-radius: 5px;
                margin-top: 10px;
                padding-top: 10px;
            }
        """)

        # Central widget
        central_widget = QWidget()
        self.setCentralWidget(central_widget)

        # Main layout
        main_layout = QVBoxLayout(central_widget)

        # Header
        header_layout = QHBoxLayout()
        title_label = QLabel("🎯 Crowd Detection Dashboard with Object Tracking")
        title_label.setAlignment(Qt.AlignCenter)
        title_label.setStyleSheet("font-size: 24px; font-weight: bold; color: #4CAF50; margin: 10px;")
        header_layout.addWidget(title_label)
        main_layout.addLayout(header_layout)

        # Control panel
        control_group = QGroupBox("Control Panel")
        control_group.setStyleSheet("QGroupBox { font-weight: bold; color: white; }")
        control_layout = QVBoxLayout(control_group)
        
        # First row: URL and grace period
        first_row = QHBoxLayout()
        
        url_label = QLabel("Stream URL:")
        self.url_input = QLineEdit(self.stream_url)
        self.url_input.setMinimumWidth(300)
        
        grace_label = QLabel("Grace Period (sec):")
        self.grace_spinbox = QDoubleSpinBox()
        self.grace_spinbox.setRange(0.5, 10.0)
        self.grace_spinbox.setSingleStep(0.5)
        self.grace_spinbox.setValue(self.grace_period)
        self.grace_spinbox.setToolTip("Time to keep tracking occluded objects")
        
        first_row.addWidget(url_label)
        first_row.addWidget(self.url_input)
        first_row.addWidget(grace_label)
        first_row.addWidget(self.grace_spinbox)
        first_row.addStretch()
        
        # Second row: Control buttons
        second_row = QHBoxLayout()
        
        self.start_btn = QPushButton("🎬 Start Detection")
        self.start_btn.clicked.connect(self.start_detection)
        
        self.stop_btn = QPushButton("⏹️ Stop Detection")
        self.stop_btn.clicked.connect(self.stop_detection)
        self.stop_btn.setEnabled(False)
        self.stop_btn.setStyleSheet("QPushButton { background-color: #f44336; } QPushButton:hover { background-color: #da190b; }")

        self.export_btn = QPushButton("📁 Export CSV")
        self.export_btn.clicked.connect(self.export_csv)
        self.export_btn.setStyleSheet("QPushButton { background-color: #2196F3; } QPushButton:hover { background-color: #0b7dda; }")

        self.clear_btn = QPushButton("🗑️ Clear Data")
        self.clear_btn.clicked.connect(self.clear_data)
        self.clear_btn.setStyleSheet("QPushButton { background-color: #FF9800; } QPushButton:hover { background-color: #e68900; }")

        second_row.addWidget(self.start_btn)
        second_row.addWidget(self.stop_btn)
        second_row.addWidget(self.export_btn)
        second_row.addWidget(self.clear_btn)
        second_row.addStretch()
        
        control_layout.addLayout(first_row)
        control_layout.addLayout(second_row)
        main_layout.addWidget(control_group)

        # Status bar
        status_group = QGroupBox("Live Statistics")
        status_group.setStyleSheet("QGroupBox { font-weight: bold; color: white; }")
        status_layout = QHBoxLayout(status_group)

        self.status_label = QLabel("Status: Stopped")
        self.status_label.setStyleSheet("color: #f44336; font-weight: bold; font-size: 16px;")
        
        self.count_label = QLabel("Total: 0")
        self.count_label.setStyleSheet("color: #4CAF50; font-weight: bold; font-size: 16px;")
        
        self.visible_label = QLabel("Visible: 0")
        self.visible_label.setStyleSheet("color: #2196F3; font-weight: bold; font-size: 16px;")
         
        self.occluded_label = QLabel("Occluded: 0")
        self.occluded_label.setStyleSheet("color: #FF9800; font-weight: bold; font-size: 16px;")
        
        self.density_label = QLabel("Density: 0.00")
        self.density_label.setStyleSheet("color: #9C27B0; font-weight: bold; font-size: 16px;")
        
        self.fps_label = QLabel("FPS: 0.00")
        self.fps_label.setStyleSheet("color: #00BCD4; font-weight: bold; font-size: 16px;")

        status_layout.addWidget(self.status_label)
        status_layout.addWidget(QLabel("|"))
        status_layout.addWidget(self.count_label)
        status_layout.addWidget(QLabel("|"))
        status_layout.addWidget(self.visible_label)
        status_layout.addWidget(QLabel("|"))
        status_layout.addWidget(self.occluded_label)
        status_layout.addWidget(QLabel("|"))
        status_layout.addWidget(self.density_label)
        status_layout.addWidget(QLabel("|"))
        status_layout.addWidget(self.fps_label)
        status_layout.addStretch()

        main_layout.addWidget(status_group)

        # Tab widget
        self.tab_widget = QTabWidget()
        
        # Video feed tab
        video_tab = QWidget()
        video_layout = QVBoxLayout(video_tab)
        
        self.video_label = QLabel()
        self.video_label.setAlignment(Qt.AlignCenter)
        self.video_label.setMinimumSize(800, 600)
        self.video_label.setStyleSheet("border: 2px solid #555; background-color: #1e1e1e;")
        self.video_label.setText("Video feed will appear here when detection starts\n\n🟢 Green: Tracked objects\n🟠 Orange: Occluded objects\n🔵 Cyan: New objects")
        
        video_layout.addWidget(self.video_label)
        self.tab_widget.addTab(video_tab, "📹 Live Video")

        # Terminal tab
        terminal_tab = QWidget()
        terminal_layout = QVBoxLayout(terminal_tab)
        
        # Terminal header with legend
        terminal_header = QHBoxLayout()
        terminal_title = QLabel("💻 Live Detection Terminal")
        terminal_title.setStyleSheet("font-weight: bold; font-size: 16px; color: #4CAF50;")
        
        # Legend
        legend_label = QLabel("🟢 LOW (<1.0) | 🟠 MEDIUM (1.0-3.0) | 🔴 HIGH (>3.0)")
        legend_label.setStyleSheet("font-size: 12px; color: #ccc; margin-left: 20px;")
        
        terminal_header.addWidget(terminal_title)
        terminal_header.addWidget(legend_label)
        terminal_header.addStretch()
        terminal_layout.addLayout(terminal_header)
        
        self.terminal_text = QTextEdit()
        self.terminal_text.setReadOnly(True)
        
        terminal_btn_layout = QHBoxLayout()
        clear_terminal_btn = QPushButton("🗑️ Clear Terminal")
        clear_terminal_btn.clicked.connect(self.clear_terminal)
        
        # Auto-scroll checkbox
        self.auto_scroll_cb = QCheckBox("Auto-scroll")
        self.auto_scroll_cb.setChecked(True)
        self.auto_scroll_cb.setStyleSheet("color: white;")
        
        terminal_btn_layout.addWidget(clear_terminal_btn)
        terminal_btn_layout.addWidget(self.auto_scroll_cb)
        terminal_btn_layout.addStretch()
        
        terminal_layout.addWidget(self.terminal_text)
        terminal_layout.addLayout(terminal_btn_layout)
        self.tab_widget.addTab(terminal_tab, "💻 Terminal Output")

        # Graphs tab
        graphs_tab = QWidget()
        graphs_layout = QVBoxLayout(graphs_tab)
        
        self.plot_widget = MatplotlibWidget(self, width=14, height=8)
        graphs_layout.addWidget(self.plot_widget)
        self.tab_widget.addTab(graphs_tab, "📊 Live Graphs")

        # Analytics tab
        analytics_tab = QWidget()
        analytics_layout = QVBoxLayout(analytics_tab)
        
        analytics_btn_layout = QHBoxLayout()
        analyze_btn = QPushButton("📈 Generate Analytics")
        analyze_btn.clicked.connect(self.generate_analytics)
        analytics_btn_layout.addWidget(analyze_btn)
        analytics_btn_layout.addStretch()
        
        self.analytics_text = QTextEdit()
        self.analytics_text.setReadOnly(True)
        self.analytics_text.setStyleSheet("QTextEdit { color: white; background-color: #1e1e1e; }")
        
        analytics_layout.addLayout(analytics_btn_layout)
        analytics_layout.addWidget(self.analytics_text)
        self.tab_widget.addTab(analytics_tab, "📊 Data Analysis")

        main_layout.addWidget(self.tab_widget)

        # Log initial message
        self.log_message(f"Dashboard initialized. Device: {self.device}")
        self.log_message(f"Object tracking enabled with {self.grace_period}s grace period")

    def log_message(self, message):
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        log_entry = f"[{timestamp}] {message}"
        self.terminal_text.append(log_entry)
        print(log_entry)

    def get_density_level(self, density):
        """Classify density into levels"""
        if density < 1.0:
            return "LOW", "#4CAF50"  # Green
        elif density < 3.0:
            return "MEDIUM", "#FF9800"  # Orange
        else:
            return "HIGH", "#f44336"  # Red

    def log_live_stats(self, stats):
        """Log live statistics to terminal"""
        current_time = datetime.now()
        date_str = current_time.strftime("%Y-%m-%d")
        time_str = current_time.strftime("%H:%M:%S")
        
        density_level, color_code = self.get_density_level(stats['density'])
        
        # Create formatted live update with tracking info
        live_update = (f"📊 LIVE | "
                      f"Date: {date_str} | "
                      f"Time: {time_str} | "
                      f"Total: {stats['count']:02d} | "
                      f"Visible: {stats['visible_count']:02d} | "
                      f"Occluded: {stats['occluded_count']:02d} | "
                      f"Density: {stats['density']:05.2f} | "
                      f"Level: {density_level}")
        
        # Add to terminal with color formatting (HTML for rich text)
        self.terminal_text.setHtml(self.terminal_text.toHtml() + 
                                  f'<span style="color: {color_code}; font-size: 14px; font-weight: bold;">{live_update}</span><br>')
        
        # Auto-scroll to bottom if enabled
        if self.auto_scroll_cb.isChecked():
            scrollbar = self.terminal_text.verticalScrollBar()
            scrollbar.setValue(scrollbar.maximum())
        
        # Limit terminal lines to prevent memory issues
        self.limit_terminal_lines()

    def log_tracking_info(self, tracking_data):
        """Log tracking-specific information"""
        if tracking_data['new_objects'] > 0:
            msg = f"🆕 {tracking_data['new_objects']} new object(s) detected and assigned IDs"
            self.terminal_text.setHtml(self.terminal_text.toHtml() + 
                                      f'<span style="color: #00BCD4; font-size: 12px;">{msg}</span><br>')

    def start_detection(self):
        if not self.model:
            QMessageBox.critical(self, "Error", "YOLO model not loaded!")
            return

        self.stream_url = self.url_input.text()
        self.grace_period = self.grace_spinbox.value()
        
        self.video_thread = VideoThread(self.model, self.stream_url, self.csv_filename, self.grace_period)
        self.video_thread.frame_ready.connect(self.update_video_frame)
        self.video_thread.stats_ready.connect(self.update_stats)
        self.video_thread.tracking_info.connect(self.log_tracking_info)
        self.video_thread.error_occurred.connect(self.handle_error)
        
        self.video_thread.running = True
        self.video_thread.start()
        
        self.start_btn.setEnabled(False)
        self.stop_btn.setEnabled(True)
        self.grace_spinbox.setEnabled(False)
        self.status_label.setText("Status: Running")
        self.status_label.setStyleSheet("color: #4CAF50; font-weight: bold; font-size: 16px;")
        
        self.log_message(f"Detection started with {self.grace_period}s grace period for occlusion tolerance")

    def stop_detection(self):
        if self.video_thread:
            self.video_thread.stop()
            self.video_thread.wait()
            self.video_thread = None
        
        self.start_btn.setEnabled(True)
        self.stop_btn.setEnabled(False)
        self.grace_spinbox.setEnabled(True)
        self.status_label.setText("Status: Stopped")
        self.status_label.setStyleSheet("color: #f44336; font-weight: bold; font-size: 16px;")
        
        self.log_message("Detection stopped")

    def update_video_frame(self, frame):
        # Convert OpenCV frame to QImage
        rgb_image = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        h, w, ch = rgb_image.shape
        bytes_per_line = ch * w
        qt_image = QImage(rgb_image.data, w, h, bytes_per_line, QImage.Format_RGB888)
        
        # Scale image to fit label
        pixmap = QPixmap.fromImage(qt_image)
        scaled_pixmap = pixmap.scaled(self.video_label.size(), Qt.KeepAspectRatio, Qt.SmoothTransformation)
        self.video_label.setPixmap(scaled_pixmap)

    def update_stats(self, stats):
        self.count_label.setText(f"Total: {stats['count']}")
        self.visible_label.setText(f"Visible: {stats['visible_count']}")
        self.occluded_label.setText(f"Occluded: {stats['occluded_count']}")
        self.density_label.setText(f"Density: {stats['density']}")
        self.fps_label.setText(f"FPS: {stats['fps']}")
        
        # Add live terminal update
        self.log_live_stats(stats)

    def handle_error(self, error_msg):
        self.log_message(f"Error: {error_msg}")
        self.stop_detection()
        QMessageBox.critical(self, "Detection Error", error_msg)

    def update_plots(self):
        if os.path.exists(self.csv_filename):
            self.plot_widget.update_plots(self.csv_filename)

    def export_csv(self):
        try:
            filename, _ = QFileDialog.getSaveFileName(
                self, "Export CSV", f"crowd_data_tracking_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
                "CSV files (*.csv)")
            
            if filename and os.path.exists(self.csv_filename):
                import shutil
                shutil.copy2(self.csv_filename, filename)
                self.log_message(f"Data exported to {filename}")
                QMessageBox.information(self, "Success", f"Data exported successfully!")
            elif not os.path.exists(self.csv_filename):
                QMessageBox.warning(self, "Warning", "No data file exists yet")
        except Exception as e:
            QMessageBox.critical(self, "Error", f"Export failed: {str(e)}")

    def clear_data(self):
        reply = QMessageBox.question(self, "Confirm", "Are you sure you want to clear all data?",
                                   QMessageBox.Yes | QMessageBox.No)
        if reply == QMessageBox.Yes:
            try:
                if os.path.exists(self.csv_filename):
                    os.remove(self.csv_filename)
                self.log_message("All data cleared")
                QMessageBox.information(self, "Success", "Data cleared successfully!")
            except Exception as e:
                QMessageBox.critical(self, "Error", f"Failed to clear data: {str(e)}")

    def clear_terminal(self):
        self.terminal_text.clear()
        self.log_message("Terminal cleared - Live updates will continue...")

    def limit_terminal_lines(self, max_lines=500):
        """Limit terminal to maximum number of lines to prevent memory issues"""
        document = self.terminal_text.document()
        if document.blockCount() > max_lines:
            # Remove oldest lines
            cursor = self.terminal_text.textCursor()
            cursor.movePosition(cursor.Start)
            cursor.movePosition(cursor.Down, cursor.KeepAnchor, document.blockCount() - max_lines)
            cursor.removeSelectedText()

    def generate_analytics(self):
        try:
            if not os.path.exists(self.csv_filename):
                QMessageBox.warning(self, "Warning", "No data available for analysis")
                return
            
            df = pd.read_csv(self.csv_filename)
            if df.empty:
                QMessageBox.warning(self, "Warning", "CSV file is empty")
                return
            
            # Generate analytics
            analytics = self.create_analytics_report(df)
            self.analytics_text.setPlainText(analytics)
            
        except Exception as e:
            QMessageBox.critical(self, "Error", f"Analytics generation failed: {str(e)}")

    def create_analytics_report(self, df):
        analytics = "=== CROWD DETECTION DATA ANALYSIS (WITH OBJECT TRACKING) ===\n\n"
        
        # Basic statistics
        analytics += "BASIC STATISTICS:\n"
        analytics += f"Total Records: {len(df)}\n"
        analytics += f"Time Range: {df['timestamp'].iloc[0]} to {df['timestamp'].iloc[-1]}\n\n"
        
        # People count statistics
        analytics += "PEOPLE COUNT STATISTICS:\n"
        analytics += f"Average Total Count: {df['total_count'].mean():.2f}\n"
        analytics += f"Average Visible Count: {df['visible_count'].mean():.2f}\n"
        analytics += f"Average Occluded Count: {df['occluded_count'].mean():.2f}\n"
        analytics += f"Maximum Total Count: {df['total_count'].max()}\n"
        analytics += f"Minimum Total Count: {df['total_count'].min()}\n"
        analytics += f"Standard Deviation: {df['total_count'].std():.2f}\n\n"
        
        # Occlusion statistics
        analytics += "OCCLUSION STATISTICS:\n"
        occlusion_rate = (df['occluded_count'] / df['total_count'] * 100).replace([np.inf, -np.inf], 0).fillna(0)
        analytics += f"Average Occlusion Rate: {occlusion_rate.mean():.2f}%\n"
        analytics += f"Maximum Occlusion Rate: {occlusion_rate.max():.2f}%\n"
        analytics += f"Minimum Occlusion Rate: {occlusion_rate.min():.2f}%\n"
        analytics += f"Total Occlusion Events: {(df['occluded_count'] > 0).sum()}\n\n"
        
        # Density statistics
        analytics += "DENSITY STATISTICS:\n"
        analytics += f"Average Density: {df['density'].mean():.2f}\n"
        analytics += f"Maximum Density: {df['density'].max():.2f}\n"
        analytics += f"Minimum Density: {df['density'].min():.2f}\n"
        analytics += f"Standard Deviation: {df['density'].std():.2f}\n\n"
        
        # FPS statistics
        analytics += "PERFORMANCE STATISTICS:\n"
        analytics += f"Average FPS: {df['fps'].mean():.2f}\n"
        analytics += f"Maximum FPS: {df['fps'].max():.2f}\n"
        analytics += f"Minimum FPS: {df['fps'].min():.2f}\n\n"
        
        # Peak detection
        peak_count_idx = df['total_count'].idxmax()
        peak_density_idx = df['density'].idxmax()
        peak_occlusion_idx = occlusion_rate.idxmax()
        
        analytics += "PEAK DETECTION:\n"
        analytics += f"Peak Total Count: {df.loc[peak_count_idx, 'total_count']} at {df.loc[peak_count_idx, 'timestamp']}\n"
        analytics += f"Peak Density: {df.loc[peak_density_idx, 'density']:.2f} at {df.loc[peak_density_idx, 'timestamp']}\n"
        analytics += f"Peak Occlusion: {occlusion_rate.iloc[peak_occlusion_idx]:.2f}% at {df.loc[peak_occlusion_idx, 'timestamp']}\n\n"
        
        # Tracking effectiveness
        analytics += "TRACKING EFFECTIVENESS:\n"
        avg_tracking_stability = (df['visible_count'] / df['total_count'] * 100).replace([np.inf, -np.inf], 0).fillna(0).mean()
        analytics += f"Average Tracking Stability: {avg_tracking_stability:.2f}%\n"
        analytics += f"(Higher percentage = fewer occlusions, better tracking)\n\n"
        
        # Correlation analysis
        analytics += f"CORRELATION ANALYSIS:\n"
        analytics += f"Total Count vs Density: {df['total_count'].corr(df['density']):.3f}\n"
        analytics += f"Visible Count vs Density: {df['visible_count'].corr(df['density']):.3f}\n"
        
        return analytics

    def cleanup(self):
        if self.video_thread:
            self.video_thread.stop()
            self.video_thread.wait()

def main():
    app = QApplication(sys.argv)
    
    # Set application properties
    app.setApplicationName("Crowd Detection Dashboard with Tracking")
    app.setApplicationVersion("2.0")
    
    # Create and show main window
    dashboard = CrowdDetectionDashboard()
    dashboard.show()
    
    sys.exit(app.exec_())

if __name__ == "__main__":
    main()