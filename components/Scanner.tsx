import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { markAttendance } from '../services/db';

interface ScannerProps {
  onScanComplete: () => void;
}

const Scanner: React.FC<ScannerProps> = ({ onScanComplete }) => {
  const [lastScannedResult, setLastScannedResult] = useState<{message: string, isError: boolean} | null>(null);
  const [scannerKey, setScannerKey] = useState(0); // Used to force remount of scanner component

  const handleScanSuccess = (decodedText: string) => {
    try {
      const result = markAttendance(decodedText);
      setLastScannedResult({
        message: result.message,
        isError: result.code === 'NOT_FOUND'
      });
      // Notify parent to refresh stats in background
      onScanComplete(); 
    } catch (e) {
      setLastScannedResult({
        message: "Error processing attendance.",
        isError: true
      });
    }
  };

  const handleResetScanner = () => {
    setLastScannedResult(null);
    setScannerKey(prev => prev + 1); // Remounts the scanner logic
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-white rounded-lg shadow-md w-full max-w-md mx-auto">
      <h2 className="text-xl font-bold mb-4">Attendance Scanner</h2>
      
      {!lastScannedResult ? (
        // Key prop forces a clean unmount/remount when scannerKey changes
        <div className="w-full">
            <QrReaderLogic key={scannerKey} onScan={handleScanSuccess} />
        </div>
      ) : (
        <div className={`text-center p-6 w-full rounded-lg border ${lastScannedResult.isError ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
          <div className="text-4xl mb-2">{lastScannedResult.isError ? '⚠️' : '✅'}</div>
          <h3 className={`text-lg font-bold ${lastScannedResult.isError ? 'text-red-800' : 'text-green-800'}`}>
            {lastScannedResult.message}
          </h3>
          <p className="text-sm text-gray-500 mt-2">{new Date().toLocaleString()}</p>
          
          <button 
            onClick={handleResetScanner}
            className="mt-6 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 w-full"
          >
            Scan Next Student
          </button>
        </div>
      )}
    </div>
  );
};

// Internal component to handle the library lifecycle
const QrReaderLogic: React.FC<{onScan: (text: string) => void}> = ({ onScan }) => {
    const scannerRef = useRef<Html5QrcodeScanner | null>(null);

    useEffect(() => {
        const scanner = new Html5QrcodeScanner(
          "reader",
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            supportedScanTypes: [0], // Camera only
            formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
            showTorchButtonIfSupported: true
          },
          /* verbose= */ false
        );
    
        scannerRef.current = scanner;
    
        scanner.render(
          (decodedText) => {
            scanner.clear(); // Stop scanning immediately
            onScan(decodedText);
          },
          (errorMessage) => {
            // ignore scan errors until success
          }
        );
    
        return () => {
          if (scannerRef.current) {
            scannerRef.current.clear().catch(err => console.error("Failed to clear scanner", err));
          }
        };
      }, [onScan]);

      return <div id="reader"></div>;
};

export default Scanner;