import React, { ReactNode } from 'react'

type cardProp = {
    title: String;
    children: React.ReactNode
}

const Card = ({title,children}: cardProp) => {
  return (
    <div>
        <h1>{title}</h1>
        <div>{children}</div>
    </div>
  )
}

export default Card