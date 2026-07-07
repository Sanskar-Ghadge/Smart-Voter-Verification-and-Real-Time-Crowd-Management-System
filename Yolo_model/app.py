from flask import Flask, jsonify
from flask_cors import CORS
from ultralytics import YOLO
from flask import Response
import cv2

app = Flask(__name__)
CORS(app)

model = YOLO("yolov8s.pt")

latest_count = 0

def generate_frames():
    global latest_count
    cap = cv2.VideoCapture(0)

    while True:
        success, frame = cap.read()
        if not success:
            break

        results = model(frame)

        count = 0

        for r in results:
            for box in r.boxes:
                if int(box.cls[0]) == 0:
                    count += 1

                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    
                    # Blur head region (top 25% of person box) for privacy shielding
                    head_y2 = y1 + int((y2 - y1) * 0.25)
                    if head_y2 > y1 and x2 > x1:
                        head_roi = frame[y1:head_y2, x1:x2]
                        if head_roi.size > 0:
                            head_roi = cv2.GaussianBlur(head_roi, (35, 35), 30)
                            frame[y1:head_y2, x1:x2] = head_roi

                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0,255,0), 2)

        latest_count = count

        cv2.putText(frame, f'People: {count}', (20,50),
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0,255,0), 2)

        ret, buffer = cv2.imencode('.jpg', frame)
        frame = buffer.tobytes()

        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
        
def detect_crowd():
    cap = cv2.VideoCapture(0)
    ret, frame = cap.read()
    cap.release()

    count = 0

    if ret:
        results = model(frame)

        for r in results:
            for box in r.boxes:
                if int(box.cls[0]) == 0:
                    count += 1

    max_capacity = 100
    return int((count / max_capacity) * 100)

@app.route('/crowd')
def crowd():
    global latest_count
    max_capacity = 10
    percentage = int(min(100, (latest_count / max_capacity) * 100))
    return jsonify({"crowd": percentage, "count": latest_count})

@app.route('/video')
def video():
    return Response(generate_frames(),
                    mimetype='multipart/x-mixed-replace; boundary=frame')

if __name__ == '__main__':
    app.run(port=5001)