'use client'
import React from 'react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart,
  Pie,
  Sector,
  Cell
} from 'recharts';
import { dietCounts } from '../apicall/get-cvs/route';

type DietGraph = {
    data: dietCounts[]
}

const COLORS = ["#8b582e","#638b2e","#2e8b74","#2e4c8b","#8b2e86","#8b2e2e"]
const CustomPieSector = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, cornerRadius, index } = props;
  
  return (
    <Sector 
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={outerRadius}
      startAngle={startAngle}
      endAngle={endAngle}
      cornerRadius={cornerRadius}
      fill={COLORS[index % COLORS.length]} 
    />
  );
};

const PieGraph = ({data}:DietGraph) => {

    if (!data || data.length === 0) {
        return <div className="w-full h-400 flex items-center justify-center bg-slate-100 rounded-xl">No data available</div>;
    }
  return (
    <div className="w-full h-96 min-h-[384px] block relative bg-slate-100 p-4 rounded-xl border-2 border-slate-300">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="diet_type"
            cx="50%"
            cy="50%"
            outerRadius={100}
            fill="#8884d8"
            label
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
    )
}

export default PieGraph