import React from 'react'
import { logoutAction } from '../actions/auth'

const LogoutButton = () => {
  return (
    <form action={logoutAction}>
        <button type='submit' className="p-4 bg-gray-300 border-2 border-gray-500 rounded-xl font-semibold">
            Log Out
        </button>
    </form>
  )
}

export default LogoutButton