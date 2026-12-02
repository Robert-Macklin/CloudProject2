"use client"
import React, { useActionState, useState } from 'react'
import { AuthFromState, loginAction, signupAction } from '../actions/auth';
import Card from '../components/Card';

const initialState: AuthFromState = {
    error: null,
    success: null
}

const AuthPage = () => {
    const [state, setState] = useState<"login"|"signup">("login");
    
    const [loginState, formLoginAction, isLoginPending] = useActionState(loginAction, initialState);
    const [signupState, formSignupAction, isSignupPending] = useActionState(signupAction, initialState);

    const isPending = state === "login" ? isLoginPending : isSignupPending;
    const activeState = state === "login" ? loginState : signupState;

  return (
    <main className='p-4 flex flex-col gap-2 w-2xl items-center'>
        <div className='mb-4 flex gap-2'>
            <button type='button' onClick={() => setState("login")} className={`p-4 bg-gray-300 border-2 border-gray-500 rounded-xl font-semibold ${state != "login" ? "" : "border-slate-500 bg-slate-800 text-slate-100"}`}>Login</button>
            <button type='button' onClick={() => setState("signup")} className={`p-4 bg-gray-300 border-2 border-gray-500 rounded-xl font-semibold ${state != "signup" ? "" : "border-slate-500 bg-slate-800 text-slate-100"}`}>Sign Up</button>
        </div>
        <Card>
            <form action={state == "login" ? formLoginAction : formSignupAction} className='space-y-4'>
                <div>
                    <label  className='text-slate-800 font-semibold text-xl'>Username:</label>
                    <input
                    id="username"
                    name='username'
                    type='text'
                    required
                    autoComplete='username'
                    disabled={isPending}
                    className='mt-1 w-full border-2 border-gray-500 rounded-xl px-3 py-2 bg-slate-300'
                    />
                </div>

                <div>
                    <label  className='text-slate-800 font-semibold text-xl'>Password:</label>
                    <input
                    id="password"
                    name='password'
                    type={state == "login" ? 'password' : 'text'}
                    required
                    autoComplete='password'
                    disabled={isPending}
                    className='mt-1 w-full border-2 border-gray-500 rounded-xl px-3 py-2 bg-slate-300'
                    />
                </div>

                {activeState.error && (
                    <p className='text-sm text-red-900' role='alert'>{activeState.error}</p>
                )}

                {activeState.success && (
                    <p className='text-sm text-green-900' role='status'>{activeState.success}</p>
                )}
                <button type='submit' disabled={isPending} className='p-4 bg-gray-300 border-2 border-gray-500 rounded-xl disabled:opacity-50'>
                    {isPending
                    ? state == "login" ?
                        "Logging in..." :
                        "Creating Account..."
                    : state == "login" ?
                        "Log in" :
                        "Sign Up"
                    }
                </button>
            </form>
            <div className='mt-6 pt-4 border-t border-slate-400 flex flex-col'>
                    <a href='/api/auth/github/start' className='p-3 text-center bg-slate-800 text-slate-100 rounded-xl font-semibold'>Contiune With GitHub</a>
            </div>
        </Card>
    </main>
  )
}

export default AuthPage