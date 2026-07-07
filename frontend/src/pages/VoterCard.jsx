function VoterCard({ user }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-md border">

      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-semibold text-lg">{user.name}</h3>
          <p className="text-sm text-gray-500"># {user.voterId}</p>
        </div>

        {user.hasVoted && (
          <span className="text-green-600 font-medium">✔ Voted</span>
        )}
      </div>

      <p className="text-sm text-gray-600 mt-2">
        {user.email}
      </p>

      {!user.hasVoted && (
        <button className="mt-3 w-full bg-gradient-to-r from-purple-500 to-blue-500 text-white py-2 rounded-lg">
          Mark as Voted
        </button>
      )}

    </div>
  )
}

export default VoterCard