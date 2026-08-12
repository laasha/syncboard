import { Student } from './types';

const firstNames = [
  'Luka', 'Mariam', 'Giorgi', 'Nino', 'Saba',
  'Ana', 'Dato', 'Elene', 'Nika', 'Salome',
  'Irakli', 'Tamar', 'Sandro', 'Ani', 'Levan',
  'Keti', 'Tornike', 'Lizi', 'Beka', 'Natia'
];

export const MOCK_STUDENTS: Student[] = firstNames.map((name, i) => {
  // Randomly assign some statuses to make the dashboard look alive
  const rand = Math.random();
  let status: Student['status'] = 'online';
  if (rand > 0.85) status = 'need_help';
  else if (rand > 0.7) status = 'idle';
  else if (rand > 0.95) status = 'offline';

  return {
    id: `std-${i + 1}`,
    name: name,
    status,
    progress: Math.floor(Math.random() * 100),
    drawingType: Math.floor(Math.random() * 5),
    isLocked: false,
  };
});
