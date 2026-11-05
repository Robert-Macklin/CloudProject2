'use client'
import React from 'react'
import { cusineAmounts } from '../api/get-cvs/route'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'

type scatterGraph = {
    data: cusineAmounts[]
}

const ScatterGraph = ({data}:scatterGraph) => {
    console.log(data)
  return (
    <div className="w-full h-96 min-h-[384px] block relative bg-slate-100 p-4 rounded-xl border-2 border-slate-300">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="category"
            dataKey="Cuisine_type"
            name="Cuisine"
            allowDuplicatedCategory={false}
            angle={-45}  
            textAnchor="end" 
            interval={0}      
            tick={{ fontSize: 11 }}
            height={70} 
          />
          <YAxis
            type="category"
            dataKey="Diet_type"
            name="Diet"
            allowDuplicatedCategory={false}
          />
          <ZAxis
            dataKey="Count"
            range={[10, 400]}
            name="Frequency"
          />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} />
          <Scatter data={data} fill="#2e4c8b" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

export default ScatterGraph