import React from 'react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { averageRow } from '../apicall/get-cvs/route';

type DietGraph = {
    data: averageRow[]
}

const BarGraph = ({data}:DietGraph) => {
  return (
    <div className="w-full h-[400px] bg-slate-100 p-4 rounded-xl border-2 border-slate-300">
        <ResponsiveContainer width={"100%"} height={"85%"}>
        <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="Diet_type" tick={{ fill: '#4B5563', fontSize: 12 }} />
          <YAxis tick={{ fill: '#4B5563', fontSize: 12 }} />
          <Tooltip />
          <Legend />

          <Bar dataKey="Carbs(g)" fill="#2e4c8b" name="Carbs (g)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Fat(g)" fill="#8b2e86" name="Fat (g)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Protein(g)" fill="#8b2e2e" name="Protein (g)" radius={[4, 4, 0, 0]} />
        </BarChart>
        </ResponsiveContainer>
    </div>
  )
}

export default BarGraph