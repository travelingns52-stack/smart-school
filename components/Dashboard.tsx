import React, { useEffect, useState } from 'react';
import { getTodayStats, getAllStudentAttendanceSummary, getStudentHistory, getRecentActivity } from '../services/db';
import { DashboardStats, AttendanceRecord, Student } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Search, UserCheck } from 'lucide-react';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<{record: AttendanceRecord, studentName: string}[]>([]);
  const [studentSummary, setStudentSummary] = useState<{student: Student, presentCount: number, lastSeen: string | null}[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [historyRecords, setHistoryRecords] = useState<AttendanceRecord[]>([]);

  const refreshData = () => {
    setStats(getTodayStats());
    setRecentActivity(getRecentActivity());
    setStudentSummary(getAllStudentAttendanceSummary());
  };

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 5000); 
    return () => clearInterval(interval);
  }, []);

  const handleViewHistory = (studentId: string) => {
    if (selectedStudent === studentId) {
        setSelectedStudent(null);
    } else {
        setSelectedStudent(studentId);
        setHistoryRecords(getStudentHistory(studentId));
    }
  };

  if (!stats) return <div className="p-8 text-center text-gray-500">Loading Attendance Data...</div>;

  const chartData = [
    { name: 'Present', value: stats.totalPresent },
    { name: 'Absent', value: stats.totalAbsent },
  ];
  const COLORS = ['#10b981', '#ef4444'];

  const filteredStudents = studentSummary.filter(item => 
    item.student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-3xl font-bold text-gray-800 tracking-tight">Daily Report</h2>
        <span className="px-4 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </div>

      {/* Top Level Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total Students</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">{stats.totalStudents}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Present Today</p>
          <p className="text-3xl font-extrabold text-green-600 mt-1">{stats.totalPresent}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Absent Today</p>
          <p className="text-3xl font-extrabold text-red-600 mt-1">{stats.totalAbsent}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Attendance Rate</p>
          <p className="text-3xl font-extrabold text-indigo-600 mt-1">{stats.attendancePercentage.toFixed(1)}%</p>
        </div>
      </div>

      {/* Gender Analysis & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-6">Gender Breakdown</h3>
          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-pink-50 rounded-lg">
               <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-pink-200 flex items-center justify-center text-pink-700 font-bold">G</div>
                   <span className="font-medium text-gray-700">Girls</span>
               </div>
               <div className="flex gap-4 text-sm">
                   <span className="text-green-700 font-bold">{stats.girlsPresent} Present</span>
                   <span className="text-red-700 font-bold">{stats.girlsAbsent} Absent</span>
               </div>
            </div>
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
               <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold">B</div>
                   <span className="font-medium text-gray-700">Boys</span>
               </div>
               <div className="flex gap-4 text-sm">
                   <span className="text-green-700 font-bold">{stats.boysPresent} Present</span>
                   <span className="text-red-700 font-bold">{stats.boysAbsent} Absent</span>
               </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-80 flex flex-col">
          <h3 className="text-lg font-bold text-gray-800 mb-2">Attendance Ratio</h3>
          <div className="flex-1">
             <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                >
                    {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Individual Student History List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <h3 className="text-lg font-bold text-gray-800">Student Directory & History</h3>
            <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                <input 
                    type="text" 
                    placeholder="Search name or roll no..." 
                    className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>
        
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                    <tr>
                        <th className="px-6 py-4">Student</th>
                        <th className="px-6 py-4">Class</th>
                        <th className="px-6 py-4">Total Present</th>
                        <th className="px-6 py-4">Last Seen</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {filteredStudents.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No students found.</td></tr>
                    ) : (
                        filteredStudents.map((item) => (
                            <React.Fragment key={item.student.id}>
                                <tr className="hover:bg-gray-50 transition">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            {item.student.icardImageBase64 ? (
                                                <img src={item.student.icardImageBase64} alt="" className="w-10 h-10 rounded-full object-cover border" />
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                                            )}
                                            <div>
                                                <div className="font-medium text-gray-900">{item.student.name}</div>
                                                <div className="text-xs text-gray-500">Roll: {item.student.rollNumber}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600">{item.student.className} - {item.student.section}</td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                            {item.presentCount} Days
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {item.lastSeen ? new Date(item.lastSeen).toLocaleDateString() : 'Never'}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button 
                                            onClick={() => handleViewHistory(item.student.id)}
                                            className="text-blue-600 hover:text-blue-900 text-sm font-medium"
                                        >
                                            {selectedStudent === item.student.id ? 'Hide History' : 'View History'}
                                        </button>
                                    </td>
                                </tr>
                                {selectedStudent === item.student.id && (
                                    <tr className="bg-gray-50">
                                        <td colSpan={5} className="px-6 py-4">
                                            <div className="bg-white rounded border border-gray-200 p-4">
                                                <h4 className="font-semibold text-gray-700 mb-3 text-sm">Attendance History for {item.student.name}</h4>
                                                {historyRecords.length === 0 ? (
                                                    <p className="text-sm text-gray-500">No attendance records found.</p>
                                                ) : (
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                                        {historyRecords.map(rec => (
                                                            <div key={rec.id} className="flex items-center gap-2 text-xs p-2 bg-green-50 text-green-700 rounded border border-green-100">
                                                                <UserCheck size={14} />
                                                                <span>{new Date(rec.date).toLocaleDateString()}</span>
                                                                <span className="text-green-500">
                                                                    {new Date(rec.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;