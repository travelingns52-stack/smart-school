import { Student, AttendanceRecord, DashboardStats } from '../types';

const STUDENTS_KEY = 'smart_school_students';
const ATTENDANCE_KEY = 'smart_school_attendance';

// --- Helper Logic ---

// Get current date in YYYY-MM-DD format based on LOCAL system time, not UTC.
// Critical for schools operating in specific timezones.
export const getLocalDate = (): string => {
  const now = new Date();
  // 'en-CA' locale consistently returns YYYY-MM-DD format
  return now.toLocaleDateString('en-CA');
};

// --- Student Logic ---

export const saveStudent = (student: Student): void => {
  const existing = getStudents();
  const updated = [...existing, student];
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(updated));
};

export const getStudents = (): Student[] => {
  const data = localStorage.getItem(STUDENTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const getStudentById = (id: string): Student | undefined => {
  const students = getStudents();
  return students.find((s) => s.id === id);
};

// --- Attendance Logic ---

export const getAttendanceRecords = (): AttendanceRecord[] => {
  const data = localStorage.getItem(ATTENDANCE_KEY);
  return data ? JSON.parse(data) : [];
};

export const markAttendance = (studentId: string): { success: boolean; message: string; code: 'PRESENT' | 'ALREADY_MARKED' | 'NOT_FOUND' } => {
  const student = getStudentById(studentId);
  if (!student) {
    return { success: false, message: 'Student ID not found in database.', code: 'NOT_FOUND' };
  }

  const today = getLocalDate();
  const records = getAttendanceRecords();

  // Check if already present today
  const alreadyMarked = records.find(
    (r) => r.studentId === studentId && r.date === today
  );

  if (alreadyMarked) {
    return { success: false, message: `Already marked Present: ${student.name}`, code: 'ALREADY_MARKED' };
  }

  const newRecord: AttendanceRecord = {
    id: crypto.randomUUID(),
    studentId,
    date: today,
    time: new Date().toISOString(), // Exact timestamp for history
    status: 'present',
  };

  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify([...records, newRecord]));
  return { success: true, message: `Marked PRESENT: ${student.name}`, code: 'PRESENT' };
};

// --- Reporting Logic ---

export const getTodayStats = (): DashboardStats => {
  const students = getStudents();
  const records = getAttendanceRecords();
  const today = getLocalDate();

  // Filter records for today where status is present
  const todayRecords = records.filter((r) => r.date === today && r.status === 'present');
  const presentStudentIds = new Set(todayRecords.map((r) => r.studentId));

  const totalStudents = students.length;
  const totalPresent = presentStudentIds.size;
  const totalAbsent = totalStudents - totalPresent;

  let girlsPresent = 0;
  let boysPresent = 0;
  let girlsAbsent = 0;
  let boysAbsent = 0;

  students.forEach((student) => {
    const isPresent = presentStudentIds.has(student.id);
    // Normalize gender string to handle case variations
    const gender = student.gender ? student.gender.trim().toLowerCase() : 'other';

    if (isPresent) {
      if (gender === 'female') girlsPresent++;
      else if (gender === 'male') boysPresent++;
    } else {
      if (gender === 'female') girlsAbsent++;
      else if (gender === 'male') boysAbsent++;
    }
  });

  const attendancePercentage = totalStudents > 0 ? (totalPresent / totalStudents) * 100 : 0;

  return {
    totalStudents,
    totalPresent,
    totalAbsent,
    girlsPresent,
    girlsAbsent,
    boysPresent,
    boysAbsent,
    attendancePercentage,
  };
};

export const getRecentActivity = (): {record: AttendanceRecord, studentName: string}[] => {
  const records = getAttendanceRecords();
  const students = getStudents();
  const studentMap = new Map(students.map(s => [s.id, s.name]));
  const today = getLocalDate();

  return records
    .filter(r => r.date === today)
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 10)
    .map(r => ({
      record: r,
      studentName: studentMap.get(r.studentId) || 'Unknown ID'
    }));
};

export const getStudentHistory = (studentId: string): AttendanceRecord[] => {
  const records = getAttendanceRecords();
  return records
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
};

export const getAllStudentAttendanceSummary = (): {student: Student, presentCount: number, lastSeen: string | null}[] => {
    const students = getStudents();
    const records = getAttendanceRecords();
    
    return students.map(student => {
        const studentRecords = records.filter(r => r.studentId === student.id && r.status === 'present');
        // Sort by time descending to get last seen
        const sortedRecords = studentRecords.sort((a,b) => new Date(b.time).getTime() - new Date(a.time).getTime());
        
        return {
            student,
            presentCount: studentRecords.length,
            lastSeen: sortedRecords.length > 0 ? sortedRecords[0].time : null
        };
    });
}