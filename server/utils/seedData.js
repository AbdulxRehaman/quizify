import User from '../models/User.js';
import Quiz from '../models/Quiz.js';

export const seedInitialData = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) return;

    const admin = await User.create({
      name: 'Quizify Admin',
      email: 'admin@quizify.com',
      password: 'password123',
      role: 'admin'
    });

    const host = await User.create({
      name: 'Prof. Elena Vance',
      email: 'host@quizify.com',
      password: 'password123',
      role: 'host'
    });

    await User.create({
      name: 'Alex Rivera',
      email: 'student@quizify.com',
      password: 'password123',
      role: 'student'
    });

    await Quiz.create([
      {
        title: 'MERN Stack Fundamentals',
        description:
          'Test your knowledge of MongoDB, Express.js, React, and Node.js core concepts.',
        category: 'Web Development',
        createdBy: host._id,
        mode: 'standard',
        status: 'published',
        randomizeQuestions: true,
        questions: [
          {
            questionText: 'Which hook is used to manage local component state in React?',
            options: ['useEffect', 'useState', 'useRef', 'useMemo'],
            correctAnswer: 1,
            points: 100,
            timeLimit: 20,
            explanation: 'useState returns a stateful value and a function to update it.'
          },
          {
            questionText: 'Which Mongoose method compiles a schema into a usable Model?',
            options: ['mongoose.create()', 'mongoose.schema()', 'mongoose.model()', 'mongoose.compile()'],
            correctAnswer: 2,
            points: 100,
            timeLimit: 20,
            explanation: 'mongoose.model(name, schema) compiles the schema into a Model.'
          },
          {
            questionText: 'What HTTP status code represents "Unauthorized" (authentication required/failed)?',
            options: ['400', '401', '403', '404'],
            correctAnswer: 1,
            points: 100,
            timeLimit: 20,
            explanation: '401 indicates missing or invalid authentication credentials.'
          },
          {
            questionText: 'Which Express middleware parses incoming JSON request bodies?',
            options: ['express.json()', 'express.static()', 'express.Router()', 'express.urlencoded()'],
            correctAnswer: 0,
            points: 100,
            timeLimit: 20,
            explanation: 'express.json() parses incoming requests with JSON payloads.'
          }
        ]
      },
      {
        title: 'Real-Time Systems & Socket.IO Sprint',
        description:
          'Fast-paced live assessment covering WebSockets, event-driven architecture, and concurrency.',
        category: 'Computer Science',
        createdBy: host._id,
        mode: 'live',
        status: 'published',
        randomizeQuestions: false,
        questions: [
          {
            questionText: 'What is the primary advantage of WebSockets over standard HTTP polling?',
            options: [
              'Full-duplex persistent connection with low latency',
              'Automatic SQL query optimization',
              'Built-in CSS compression',
              'Zero server memory usage'
            ],
            correctAnswer: 0,
            points: 200,
            timeLimit: 15,
            explanation: 'WebSockets keep a persistent bi-directional TCP channel open.'
          },
          {
            questionText: 'In Socket.IO, which method broadcasts an event to all sockets inside a specific room?',
            options: ['socket.broadcast()', 'io.to(room).emit()', 'io.listen(room)', 'socket.joinRoom()'],
            correctAnswer: 1,
            points: 200,
            timeLimit: 15,
            explanation: 'io.to(room).emit() sends the event to every connected client in that room.'
          },
          {
            questionText: 'Why should live quiz countdown timers be managed on the server instead of only the client?',
            options: [
              'Browsers cannot run JavaScript timers',
              'Prevents client clock tampering and ensures synchronized state across players',
              'MongoDB requires server timers',
              'CSS animations depend on server time'
            ],
            correctAnswer: 1,
            points: 200,
            timeLimit: 15,
            explanation: 'Server-authoritative timers prevent cheating and keep all clients in sync.'
          }
        ]
      },
      {
        title: 'JavaScript ES6+ Mastery',
        description:
          'Deep dive into promises, destructuring, closures, and modern JavaScript syntax.',
        category: 'Programming',
        createdBy: admin._id,
        mode: 'standard',
        status: 'published',
        randomizeQuestions: true,
        questions: [
          {
            questionText: 'What does Promise.all() do if one of the input promises rejects?',
            options: [
              'Ignores the rejection and resolves remaining values',
              'Immediately rejects with the reason of the first rejected promise',
              'Retries the failed promise automatically',
              'Returns null for all promises'
            ],
            correctAnswer: 1,
            points: 100,
            timeLimit: 25,
            explanation: 'Promise.all fails fast and rejects as soon as any promise rejects.'
          },
          {
            questionText: 'Which operator is used for shallow copying object properties into a new object?',
            options: ['Rest/Spread (...)', 'Nullish coalescing (??)', 'Optional chaining (?.)', 'Bitwise OR (|)'],
            correctAnswer: 0,
            points: 100,
            timeLimit: 20,
            explanation: 'Object spread {...obj} creates a shallow copy of enumerable properties.'
          },
          {
            questionText: 'What is the output of typeof null in JavaScript?',
            options: ['"null"', '"undefined"', '"object"', '"boolean"'],
            correctAnswer: 2,
            points: 100,
            timeLimit: 15,
            explanation: 'Due to a historical quirk in JS, typeof null evaluates to "object".'
          }
        ]
      }
    ]);

    console.log('Seeded initial Quizify users (admin, host, student) and sample quizzes.');
  } catch (error) {
    console.error('Seed warning:', error.message);
  }
};
