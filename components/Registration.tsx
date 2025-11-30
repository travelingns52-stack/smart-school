import React, { useState } from 'react';
import QRCode from 'qrcode';
import { extractStudentData } from '../services/ocr';
import { saveStudent } from '../services/db';
import { Student } from '../types';
import { Loader2, Upload, Save, FileDown, RefreshCw } from 'lucide-react';

const Registration: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedStudent, setGeneratedStudent] = useState<Student | null>(null);
  
  // Form State matches the requirements strictly
  const [formData, setFormData] = useState({
    name: '',
    fatherName: '',
    schoolName: '',
    className: '',
    section: '',
    rollNumber: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
  });

  // Helper to resize image before saving (Logic Optimization for LocalStorage)
  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 500; // Limit width for storage efficiency
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.7)); // Compress to 70% quality
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      
      // Resize immediately for preview and eventual storage
      const resizedBase64 = await resizeImage(file);
      setImagePreview(resizedBase64);
    }
  };

  const processImage = async () => {
    if (!imageFile) return;
    setIsProcessing(true);
    
    try {
      // 1. OCR Extraction using Gemini
      const ocrResult = await extractStudentData(imageFile);
      
      // 2. Fill Form with OCR data, fallback to empty strings for manual entry
      setFormData(prev => ({
        ...prev,
        name: ocrResult.name || '',
        fatherName: ocrResult.fatherName || '',
        schoolName: ocrResult.schoolName || '',
        className: ocrResult.className || '',
        section: ocrResult.section || '',
        rollNumber: ocrResult.rollNumber || '',
        gender: (ocrResult.gender as any) || 'Male',
      }));
    } catch (err) {
      console.error(err);
      alert("OCR Failed. Please enter details manually.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRegister = async () => {
    if (!formData.name || !imagePreview) {
      alert("Name and I-Card image are required.");
      return;
    }

    // 1. Generate Unique ID
    const studentId = crypto.randomUUID();

    // 2. Generate Real QR Code Image (Data URI)
    try {
      // The QR code contains strictly the Student ID for secure matching
      const qrDataUrl = await QRCode.toDataURL(studentId, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        width: 400,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      // 3. Create Student Object (Data Model)
      const newStudent: Student = {
        id: studentId,
        name: formData.name,
        fatherName: formData.fatherName,
        schoolName: formData.schoolName,
        className: formData.className,
        section: formData.section,
        rollNumber: formData.rollNumber,
        gender: formData.gender,
        icardImageBase64: imagePreview, // Stored I-card image
        qrCodeBase64: qrDataUrl, // Stored QR image
        createdAt: Date.now(),
      };

      // 4. Save to Database
      saveStudent(newStudent);
      setGeneratedStudent(newStudent);
    } catch (e) {
      console.error(e);
      alert("Failed to generate QR or save student.");
    }
  };

  const resetForm = () => {
    setImageFile(null);
    setImagePreview(null);
    setGeneratedStudent(null);
    setFormData({
      name: '',
      fatherName: '',
      schoolName: '',
      className: '',
      section: '',
      rollNumber: '',
      gender: 'Male',
    });
  };

  if (generatedStudent) {
    return (
      <div className="p-6 bg-white rounded-lg shadow-lg text-center animate-in fade-in">
        <h2 className="text-2xl font-bold text-green-600 mb-4">Registration Successful</h2>
        
        <div className="flex flex-col items-center justify-center gap-6">
          <div className="bg-white p-4 rounded-xl border-2 border-dashed border-gray-300 shadow-sm">
             {/* Display the Generated Real QR Image */}
             <img src={generatedStudent.qrCodeBase64} alt="Student QR" className="w-56 h-56 mx-auto" />
             <p className="mt-2 text-xs font-mono text-gray-500 uppercase tracking-widest">ID: {generatedStudent.id.split('-')[0]}</p>
          </div>
          
          <div className="text-left bg-blue-50 p-4 rounded w-full max-w-md space-y-2 text-sm text-blue-900">
            <p><strong>Name:</strong> {generatedStudent.name}</p>
            <p><strong>Father's Name:</strong> {generatedStudent.fatherName}</p>
            <p><strong>School:</strong> {generatedStudent.schoolName}</p>
            <p><strong>Class:</strong> {generatedStudent.className} - {generatedStudent.section}</p>
          </div>

          <div className="flex flex-wrap gap-4 justify-center">
             <a 
               href={generatedStudent.qrCodeBase64} 
               download={`${generatedStudent.name.replace(/\s+/g, '_')}_QR.png`}
               className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition"
             >
               <FileDown size={18} /> Download QR Image
             </a>
             <button 
               onClick={resetForm}
               className="flex items-center gap-2 px-6 py-3 border border-gray-300 rounded hover:bg-gray-50 transition"
             >
               <RefreshCw size={18} /> Register New Student
             </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-gray-800">
        <Upload className="w-6 h-6 text-blue-600" /> Student Registration
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Step 1: Upload & OCR */}
        <div className="md:col-span-1 space-y-4">
          <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:bg-gray-50 transition bg-white text-center">
            <label className="cursor-pointer block">
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              {imagePreview ? (
                <img src={imagePreview} alt="Preview" className="w-full h-48 object-cover rounded mb-2" />
              ) : (
                <div className="py-10 text-gray-400">
                  <Upload className="w-12 h-12 mx-auto mb-2" />
                  <span className="text-sm">Upload I-Card</span>
                </div>
              )}
            </label>
            {imagePreview && !isProcessing && (
              <button 
                onClick={processImage} 
                className="w-full mt-2 py-2 px-4 bg-blue-600 text-white text-sm rounded font-medium hover:bg-blue-700 shadow-sm"
              >
                Auto-Extract Details
              </button>
            )}
            {isProcessing && (
               <div className="w-full mt-2 py-2 bg-blue-50 text-blue-700 rounded flex items-center justify-center gap-2 text-sm">
                 <Loader2 className="animate-spin w-4 h-4" /> OCR Processing...
               </div>
            )}
          </div>
        </div>

        {/* Step 2: Verify/Edit Data */}
        <div className="md:col-span-2 bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase">Student Name</label>
              <input 
                className="w-full p-2 border rounded mt-1 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                placeholder="Required"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Father's Name</label>
                <input 
                  className="w-full p-2 border rounded mt-1 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  value={formData.fatherName} 
                  onChange={(e) => setFormData({...formData, fatherName: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">School Name</label>
                <input 
                  className="w-full p-2 border rounded mt-1 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  value={formData.schoolName} 
                  onChange={(e) => setFormData({...formData, schoolName: e.target.value})}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Class</label>
                <input 
                  className="w-full p-2 border rounded mt-1 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  value={formData.className} 
                  onChange={(e) => setFormData({...formData, className: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Section</label>
                <input 
                  className="w-full p-2 border rounded mt-1 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  value={formData.section} 
                  onChange={(e) => setFormData({...formData, section: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase">Roll No</label>
                <input 
                  className="w-full p-2 border rounded mt-1 focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  value={formData.rollNumber} 
                  onChange={(e) => setFormData({...formData, rollNumber: e.target.value})}
                />
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase">Gender</label>
              <div className="flex gap-4 mt-1">
                {['Male', 'Female', 'Other'].map(g => (
                  <label key={g} className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="gender" 
                      value={g} 
                      checked={formData.gender === g}
                      onChange={(e) => setFormData({...formData, gender: e.target.value as any})}
                    />
                    <span className="text-sm">{g}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t">
            <button 
              onClick={handleRegister}
              disabled={!formData.name}
              className="w-full py-3 bg-green-600 text-white text-lg font-bold rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <Save size={20} /> Generate QR & Save Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Registration;