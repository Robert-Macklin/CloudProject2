import React from 'react'
import { dietRow } from '../api/get-cvs/route'

type itemRow = {
    itemRow: dietRow
}

const DietItemRow = ({itemRow}:itemRow) => {
  return (
    <div className='w-full flex flex-col items-center gap-1'>
        <p className='p-2 bg-blue-200 border-2 rounded-full border-blue-300 text-blue-800 font-semibold'>{itemRow.Diet_type}</p>
        <p className='text-center text-slate-800 font-bold'>{itemRow.Recipe_name}</p>
        <p className='text-center text-slate-600 font-semibold'>{itemRow.Cuisine_type}</p>
        <div className='flex flex-row'>
            <p className='text-slate-800 font-bold'>{"Protein(g): "}</p>
            <p className='text-slate-600 font-semibold'>{itemRow['Protein(g)']}</p>
        </div>
        <div className='flex flex-row'>
            <p className='text-slate-800 font-bold'>{"Carbs(g): "}</p>
            <p className='text-slate-600 font-semibold'>{itemRow["Carbs(g)"]}</p>
        </div>
        <div className='flex flex-row'>
            <p className='text-slate-800 font-bold'>{"Fats(g): "}</p>
            <p className='text-slate-600 font-semibold'>{itemRow["Fat(g)"]}</p>
        </div>
    </div>
  )
}

export default DietItemRow