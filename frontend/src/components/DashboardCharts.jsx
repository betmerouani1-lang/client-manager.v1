import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const ProjectTimeline = ({ projects }) => {
  const timelineData = projects.map(project => ({
    name: project.name,
    start: new Date(project.startDate),
    end: project.endDate ? new Date(project.endDate) : new Date(),
    progress: project.progress || 0,
  }));

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-2xl p-6 shadow-xl">
      <h3 className="text-xl font-bold mb-4 text-white">Project Timeline</h3>
      <div className="overflow-x-auto">
        <LineChart width={800} height={300} data={timelineData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="progress" stroke="#8884d8" />
        </LineChart>
      </div>
    </div>
  );
};

const FinancialMetrics = ({ data }) => {
  const { revenue, expenses, profit } = data;

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-2xl p-6 shadow-xl">
      <h3 className="text-xl font-bold mb-4 text-white">Financial Overview</h3>
      <BarChart
        width={800}
        height={300}
        data={[
          { name: 'Revenue', amount: revenue },
          { name: 'Expenses', amount: expenses },
          { name: 'Profit', amount: profit },
        ]}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="amount" fill="#82ca9d" />
      </BarChart>
    </div>
  );
};

const PerformanceMetrics = ({ architects }) => {
  const performanceData = architects.map(architect => ({
    name: `${architect.firstName} ${architect.lastName}`,
    completedProjects: architect.stats?.completedProjects || 0,
    ongoingProjects: architect.stats?.ongoingProjects || 0,
    efficiency: architect.stats?.efficiency || 0,
  }));

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-2xl p-6 shadow-xl">
      <h3 className="text-xl font-bold mb-4 text-white">Team Performance</h3>
      <BarChart width={800} height={300} data={performanceData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="completedProjects" fill="#8884d8" />
        <Bar dataKey="ongoingProjects" fill="#82ca9d" />
      </BarChart>
    </div>
  );
};

const ProjectDistribution = ({ projects }) => {
  const statusData = [
    { name: 'Active', value: projects.filter(p => p.status === 'active').length },
    { name: 'Completed', value: projects.filter(p => p.status === 'completed').length },
    { name: 'On Hold', value: projects.filter(p => p.status === 'on-hold').length },
  ];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28'];

  return (
    <div className="bg-white/10 backdrop-blur-2xl rounded-2xl p-6 shadow-xl">
      <h3 className="text-xl font-bold mb-4 text-white">Project Distribution</h3>
      <PieChart width={400} height={300}>
        <Pie
          data={statusData}
          cx={200}
          cy={150}
          labelLine={false}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {statusData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </div>
  );
};

export { ProjectTimeline, FinancialMetrics, PerformanceMetrics, ProjectDistribution };
