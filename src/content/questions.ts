import { natureQuizzes } from './quiz-1.ts'
import { marketQuizzes } from './quiz-2.ts'
import { failureQuizzes } from './quiz-3.ts'

export const difficulties = ['Foundation', 'Intermediate', 'Advanced', 'A* challenge'] as const
export type Difficulty = typeof difficulties[number]
export type Option = { text: string; feedback: string; correct: boolean }
export type QuizQuestion = {
  id: string; topic: string; prompt: string; options: Option[]; difficulty: Difficulty
}
const banks: Record<string, string> = { ...natureQuizzes, ...marketQuizzes, ...failureQuizzes }
export const quizQuestions: QuizQuestion[] = Object.entries(banks).flatMap(([topic, raw]) =>
  raw.trim().split('\n').map((line, index) => {
    const [prompt, ...options] = line.split('|')
    return {
      id: `quiz-${topic}-${index + 1}`, topic, prompt,
      difficulty: difficulties[index < 4 ? 0 : index < 9 ? 1 : index < 13 ? 2 : 3],
      options: options.map((value, i) => {
        const [text, feedback] = value.split('~')
        return { text, feedback, correct: i === 0 }
      }),
    }
  }),
)
export const quizByTopic = quizQuestions.reduce<Record<string, QuizQuestion[]>>((groups, question) => {
  const list = groups[question.topic] ?? (groups[question.topic] = [])
  list.push(question)
  return groups
}, {})
