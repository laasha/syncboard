import type { Quiz } from '../../types';

/** Seed quizzes shown when no saved data exists in localStorage */
export const INITIAL_QUIZZES: Quiz[] = [
  {
    id: 'quiz-geom-1',
    title: 'გეომეტრიის საფუძვლები: სამკუთხედები',
    questions: [
      {
        id: 'geom-q1',
        question: 'რას უდრის სამკუთხედის შიგა კუთხეების ჯამი?',
        options: ['90°', '180°', '270°', '360°'],
        correctOptionIndex: 1,
      },
      {
        id: 'geom-q2',
        question: 'რა ჰქვია სამკუთხედს, რომლის ორი გვერდი ტოლია?',
        options: ['ტოლგვერდა', 'ტოლფერდა', 'მართკუთხა', 'სხვადასხვანაბიჯა'],
        correctOptionIndex: 1,
      },
      {
        id: 'geom-q3',
        question:
          'მართკუთხა სამკუთხედის ერთ-ერთი მახვილი კუთხე 35°-ია. რას უდრის მეორე მახვილი კუთხე?',
        options: ['35°', '45°', '55°', '65°'],
        correctOptionIndex: 2,
      },
    ],
    isActive: false,
  },
  {
    id: 'quiz-alg-1',
    title: 'ალგებრა: წრფივი განტოლებები',
    questions: [
      {
        id: 'alg-q1',
        question: 'ამოხსენით განტოლება: 2x + 5 = 15. რას უდრის x?',
        options: ['3', '5', '7', '10'],
        correctOptionIndex: 1,
      },
      {
        id: 'alg-q2',
        question:
          'თუ x = -2, რას უდრის გამოსახულების მნიშვნელი: 3x^2 - 4?',
        options: ['-16', '-8', '4', '8'],
        correctOptionIndex: 3,
      },
    ],
    isActive: false,
  },
];
