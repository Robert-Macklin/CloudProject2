import React, { ReactNode } from 'react'

type cardProp = {
    title?: String;
    children: React.ReactNode
}

const Card = ({title,children}: cardProp) => {
  return (
    <div className='p-4 bg-slate-200 rounded-xl border-2 border-slate-300'>
        {title && <h2 className='text-slate-800 font-semibold text-xl'>{title}</h2>}
        <div className='w-full'>{children}</div>
    </div>
  )
}

export default Card