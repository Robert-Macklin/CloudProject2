import React, { Suspense } from 'react'
import { getCurrentUser } from '../actions/auth'
import LogoutButton from './LogoutButton'

async function UserStatus() {
  const username = await getCurrentUser()

  if(!username) {
    return 
  }
  return (
    <div className="flex w-2xl justify-end gap-2">
      <div className="flex items-center">
        <div className="w-10 h-10 bg-slate-700 rounded-full border-2 border-slate-200 flex justify-center items-center">
          <p className="font-semibold text-center text-slate-200 text-center">{username[0]}</p>
        </div>
        <p className="p-1 font-semibold text-center">{username}</p>
      </div>
      <LogoutButton/>
    </div>
  )
        
}

export function Header() {
  return (
    <header className='p-4 bg-slate-200 border-b-2 border-slate-300 w-full flex justify-between'>
      <h1 className='text-slate-800 font-semibold text-xl'>Diet Analysis Azure App</h1>
      <Suspense>
        <UserStatus />
      </Suspense>
    </header>
  )
}
