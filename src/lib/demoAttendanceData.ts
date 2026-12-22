export type DivisionKey = 'A' | 'B' | 'C';

export interface DemoStudent {
  id: string;
  full_name: string;
  roll_number: string;
  rbt_number: string;
  division: DivisionKey;
  parent_contact: string;
  defaultStatus: 'Present' | 'Absent';
}

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharva', 'Advik', 'Pranav', 'Rishabh', 'Kabir', 'Ananya', 'Diya', 'Saanvi', 'Aadhya',
  'Pari', 'Anika', 'Navya', 'Myra', 'Ira', 'Meera', 'Riya', 'Kavya', 'Neha', 'Pooja',
  'Rohan', 'Siddharth', 'Tanvi', 'Shreya', 'Karan', 'Nikhil', 'Varun', 'Sneha',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Deshmukh', 'Kulkarni', 'Joshi', 'Verma', 'Gupta', 'Nair', 'Reddy', 'Mehta',
  'Iyer', 'Chopra', 'Malhotra', 'Bhatia', 'Saxena', 'Tiwari', 'Pandey', 'Mishra', 'Chavan', 'Pawar',
  'More', 'Shinde', 'Jadhav', 'Patil', 'Bhosale', 'Gokhale', 'Apte', 'Bhatt', 'Rao', 'Menon',
];

function buildDivisionStudents(division: DivisionKey, offset: number): DemoStudent[] {
  const list: DemoStudent[] = [];
  const rollPrefix = division === 'A' ? 'CS21' : division === 'B' ? 'CS22' : 'CS23';
  for (let i = 1; i <= 76; i++) {
    const fn = FIRST_NAMES[(i + offset) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 3 + offset) % LAST_NAMES.length];
    const numStr = String(i).padStart(2, '0');
    const divCode = division === 'A' ? '10' : division === 'B' ? '20' : '30';

    list.push({
      id: `demo-${division}-${i}`,
      full_name: `${fn} ${ln}`,
      roll_number: `${rollPrefix}${numStr}`,
      rbt_number: `RBT25CS${division}${numStr}`,
      division,
      parent_contact: `+91-9000${divCode}${String(i).padStart(4, '0')}`,
      defaultStatus: i % 5 === 0 ? 'Absent' : 'Present',
    });
  }
  return list;
}

export const DEMO_STUDENTS: DemoStudent[] = [
  ...buildDivisionStudents('A', 0),
  ...buildDivisionStudents('B', 7),
  ...buildDivisionStudents('C', 14),
];
