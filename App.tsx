import React, { useState } from 'react';
import Registration from './components/Registration';
import Scanner from './components/Scanner';
import Dashboard from './components/Dashboard';
import { LayoutDashboard, UserPlus, QrCode } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'register' | 'scan'>('dashboard');

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-blue-700 text-white p-4 shadow-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
            <QrCode className="w-8 h-8" />
            Smart School <span className="text-blue-200 font-light hidden sm:inline">QR Attendance</span>
          </h1>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-6">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'register' && <Registration />}
        {activeTab === 'scan' && (
          <div className="flex flex-col items-center">
            <Scanner onScanComplete={() => {}} />
            <p className="mt-4 text-gray-500 text-sm max-w-xs text-center">
              Point the camera at a student's QR code to mark them present instantly.
            </p>
          </div>
        )}
      </main>

      {/* Bottom Navigation (Mobile First approach) */}
      <nav className="bg-white border-t fixed bottom-0 w-full z-20 md:static md:w-auto md:border-none md:bg-transparent">
         {/* MD+ Screen: We could move this to a sidebar, but for simplicity keeping logic central, 
             we will just style the bottom bar to look like tabs on desktop via 'md:' classes if needed, 
             but typically for this app style, a sticky bottom nav works well for mobile operators.
             Let's just keep it sticky bottom for all for consistency in this demo.
          */}
        <div className="flex justify-around items-center h-16 max-w-5xl mx-auto shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] md:shadow-none bg-white">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'dashboard' ? 'text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <LayoutDashboard size={24} />
            <span className="text-xs font-medium">Reports</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('scan')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'scan' ? 'text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <div className="bg-blue-600 text-white rounded-full p-2 -mt-6 shadow-lg border-4 border-white">
               <QrCode size={28} />
            </div>
            <span className="text-xs font-medium">Scan</span>
          </button>

          <button 
            onClick={() => setActiveTab('register')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'register' ? 'text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <UserPlus size={24} />
            <span className="text-xs font-medium">Register</span>
          </button>
        </div>
      </nav>
      {/* Spacer for bottom nav on mobile */}
      <div className="h-16 md:hidden"></div>
    </div>
  );
};

export default App;
