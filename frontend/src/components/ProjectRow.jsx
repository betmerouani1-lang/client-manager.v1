// src/components/ProjectRow.jsx
import React from 'react';

export default function ProjectRow({ project, onToggleDone, onEdit, onPayments }) {
  // never call .split on undefined
  const displayClient = project.client || '';
  const rawArchitect = project.architect || '';
  const displayArchitect = rawArchitect.split(' (')[0];

  return (
    <tr className="even:bg-gray-50">
      <td className="p-2 border">{project.name}</td>
      <td className="p-2 border">{displayClient}</td>
      <td className="p-2 border">{displayArchitect}</td>
      <td className="p-2 border">{project.totalCost}</td>
      <td className="p-2 border">{project.remainingBalance}</td>
      <td className="p-2 border flex justify-center">
        <input
          type="checkbox"
          checked={!!project.completed}
          onChange={e => onToggleDone(project._id, e.target.checked)}
        />
      </td>
      <td className="p-2 border flex gap-2">
        <button
          onClick={() => onEdit(project)}
          className="px-2 py-1 bg-blue-600 text-white rounded"
        >
          Edit
        </button>
        <button
          onClick={() => onPayments(project._id)}
          className="px-2 py-1 bg-yellow-600 text-white rounded"
        >
          Payments
        </button>
      </td>
    </tr>
  );
}
