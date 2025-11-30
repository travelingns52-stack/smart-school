export interface Student {
  id: string; // Unique UUID
  name: string;
  fatherName: string;
  schoolName: string;
  className: string;
  section: string;
  rollNumber: string;
  gender: 'Male' | 'Female' | 'Other';
  icardImageBase64: string; // Stored I-Card image
  qrCodeBase64: string; // The generated QR code image (Data URI)
  createdAt: number;
}

export type AttendanceStatus = 'present' | 'absent';

export interface AttendanceRecord {
  id: string; // Unique ID for the record
  studentId: string;
  date: string; // Format YYYY-MM-DD
  time: string; // ISO String
  status: AttendanceStatus;
}

export interface DashboardStats {
  totalStudents: number;
  totalPresent: number;
  totalAbsent: number;
  girlsPresent: number;
  girlsAbsent: number;
  boysPresent: number;
  boysAbsent: number;
  attendancePercentage: number;
}

export interface OcrResult {
  name?: string;
  fatherName?: string;
  schoolName?: string;
  className?: string;
  section?: string;
  rollNumber?: string;
  gender?: 'Male' | 'Female' | 'Other';
}
