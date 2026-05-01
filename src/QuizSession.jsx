/**
 * QuizSession.jsx
 * 通用做题界面，支持三种模式：
 *   mode='practice'  - 练习模式：点击即显示对错+下一题
 *   mode='compose'   - 组题模式：同 practice
 *   mode='exam'      - 考试模式：做完才显示结果
 *
 * props:
 *   questions    [{...q, suiteId}]  带 suiteId 的题目数组
 *   mode         'practice'|'compose'|'exam'
 *   onFinish     (result) => void
 *   store        useStore() 返回值
 *   suiteId      number (套题编号，仅 practice 模式用于标记进度)
 *   title        string
 */
import { useState, useMemo, useEffect, useRef } from 'react'
import { qKey } from './useStore'

const CHOICE_LABELS = ['A', 'B', 'C', 'D']

// ── 判断题选项 ──────────────────────────────────────────────────────────────
function JudgeOptions({ value, onChange, disabled }) {
  return (
    <div className="flex gap-4 mt-3">
      {[['Y', '✓ 正确'], ['N', '✗ 错误']].map(([v, label]) => (
        <button
          key={v}
          disabled={disabled}
          onClick={() => !disabled && onChange(v)}
          className={`flex-1 py-3 rounded-xl text-base font-medium transition-all border-2
            ${value === v
              ? v === 'Y' ? 'bg-green-500 border-green-500 text-white' : 'bg-red-400 border-red-400 text-white'
              : 'bg-white border-gray-200 text-gray-700 hover:border-blue-400'
            }
            ${disabled ? 'opacity-70 cursor-default' : 'cursor-pointer'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// ── 选择题选项（含图片） ─────────────────────────────────────────────────────
function ChoiceOptions({ options, optionImages, value, onChange, disabled, correctAnswer, showResult }) {
  const optImgs = optionImages || {}
  return (
    <div className="flex flex-col gap-2 mt-3">
      {CHOICE_LABELS.filter(l => options[l] || optImgs[l]).map(label => {
        let cls = 'bg-white border-gray-200 text-gray-700'
        if (showResult) {
          if (label === correctAnswer) cls = 'bg-green-100 border-green-500 text-green-800 font-semibold'
          else if (label === value && label !== correctAnswer) cls = 'bg-red-100 border-red-400 text-red-700'
        } else if (value === label) {
          cls = 'bg-blue-100 border-blue-500 text-blue-800'
        }
        const hasImg = !!optImgs[label]
        const optText = options[label]
        return (
          <button
            key={label}
            disabled={disabled}
            onClick={() => !disabled && onChange(label)}
            className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm leading-relaxed
              ${cls}
              ${disabled ? 'cursor-default' : 'cursor-pointer hover:border-blue-400'}
              ${hasImg && !optText ? 'py-2' : ''}`}
          >
            <span className="font-bold mr-2">{label}.</span>
            {optText && <span>{optText}</span>}
            {hasImg && (
              <span className={`inline-block ${optText ? 'ml-2 align-middle' : ''}`}>
                <img
                  src={`/imgs/${optImgs[label]}`}
                  alt={`选项${label}`}
                  className="max-h-16 max-w-full object-contain"
                />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

// ── 题号导航面板 ────────────────────────────────────────────────────────────
function QuestionNav({ questions, answers, submitted, currentIdx, onJump, mode }) {
  const isExam = mode === 'exam'
  return (
    <div className="mt-4 bg-white rounded-2xl shadow-sm p-4">
      <div className="text-xs text-gray-400 mb-3">题目导航（点击跳转）</div>
      <div className="flex flex-wrap gap-2">
        {questions.map((q, i) => {
          const k = qKey(questions[i])
          const answered = !!answers[k]
          const confirmed = !!submitted[k]
          return (
            <button key={i}
              onClick={() => onJump(i)}
              className={`w-9 h-9 rounded-lg text-sm font-medium transition-all
                ${i === currentIdx
                  ? 'bg-blue-500 text-white scale-110 ring-2 ring-blue-300'
                  : isExam
                    ? answered ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'
                    : confirmed
                      ? (answers[k] === questions[i].answer
                          ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600')
                      : answered
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-gray-100 text-gray-400'}
                hover:scale-105`}>
              {i + 1}
            </button>
          )
        })}
      </div>
      {!isExam && (
        <div className="flex gap-3 mt-3 text-xs text-gray-400 flex-wrap">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 border border-green-300 inline-block" />做对</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 border border-red-300 inline-block" />做错</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-100 border border-orange-300 inline-block" />已选未确认</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-100 border border-gray-300 inline-block" />未做</span>
        </div>
      )}
    </div>
  )
}

// ── 计时器 ──────────────────────────────────────────────────────────────────
function Timer({ active, onTimeUp }) {
  const [seconds, setSeconds] = useState(0)
  const intervalRef = useRef(null)
  const onTimeUpRef = useRef(onTimeUp)
  onTimeUpRef.current = onTimeUp

  useEffect(() => {
    if (active) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => {
          const next = s + 1
          if (next >= 3600) { // 60分钟上限
            clearInterval(intervalRef.current)
            onTimeUpRef.current?.()
            return next
          }
          return next
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [active])

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  const isWarning = seconds >= 2700 // 45分钟警告

  return (
    <span className={`text-sm font-mono font-medium px-2 py-1 rounded-lg
      ${isWarning ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-600'}`}>
      {mm}:{ss}
    </span>
  )
}

// ── 主做题界面 ───────────────────────────────────────────────────────────────
export default function QuizSession({ questions, mode, onFinish, store, suiteId, title }) {
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState({})
  const [examFinished, setExamFinished] = useState(false)
  const [timerActive, setTimerActive] = useState(false)

  const isPractice = mode === 'practice' || mode === 'compose'
  const isExam = mode === 'exam'

  const q = questions[idx]
  const key = q ? qKey(q) : null
  const userAnswer = answers[key] || null
  const isConfirmed = submitted[key] || false
  const isCorrect = userAnswer && q && userAnswer === q.answer

  // 考试模式：启动计时器
  useEffect(() => {
    if (isExam) setTimerActive(true)
    return () => setTimerActive(false)
  }, [isExam])

  // 点击选项 → 直接确认（练习/组题模式）
  function handleChoiceChange(label) {
    if (isConfirmed) return
    const newAnswers = { ...answers, [key]: label }
    setAnswers(newAnswers)
    // 直接提交答案并显示结果
    setSubmitted(prev => ({ ...prev, [key]: true }))
    // 更新错题库
    if (label === q.answer) {
      store.removeWrong(q)
    } else {
      store.addWrong(q)
    }
  }

  // 点击判断选项
  function handleJudgeChange(label) {
    if (isConfirmed) return
    const newAnswers = { ...answers, [key]: label }
    setAnswers(newAnswers)
    setSubmitted(prev => ({ ...prev, [key]: true }))
    if (label === q.answer) {
      store.removeWrong(q)
    } else {
      store.addWrong(q)
    }
  }

  // 交卷（考试模式）
  function submitExam() {
    questions.forEach(question => {
      const k = qKey(question)
      const ua = answers[k]
      if (ua === question.answer) {
        store.removeWrong(question)
      } else if (ua) {
        store.addWrong(question)
      }
    })
    setTimerActive(false)
    setExamFinished(true)
  }

  // 考试结果数据
  const examResults = useMemo(() => {
    if (!examFinished) return null
    return questions.map(question => {
      const k = qKey(question)
      const ua = answers[k]
      return { question, userAnswer: ua, correct: ua === question.answer }
    })
  }, [examFinished, questions, answers])

  const correctCount = examResults ? examResults.filter(r => r.correct).length : 0

  // ── 考试完成页 ────────────────────────────────────────────────────────────
  if (isExam && examFinished) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-4">
          <div className="text-center mb-6">
            <div className="text-4xl font-bold text-blue-600 mb-1">{correctCount} / {questions.length}</div>
            <div className="text-gray-500">答对题数</div>
            <div className={`mt-2 text-lg font-semibold ${correctCount >= 12 ? 'text-green-600' : 'text-orange-500'}`}>
              {correctCount >= 12 ? '优秀！继续保持' : correctCount >= 9 ? '良好，再接再厉' : '需要加强练习'}
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            {examResults.map((r, i) => (
              <div key={i} className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold
                ${r.correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                {i + 1}
              </div>
            ))}
          </div>
        </div>
        {examResults.map((r, i) => (
          <div key={i} className={`bg-white rounded-xl shadow-sm p-4 mb-3 border-l-4
            ${r.correct ? 'border-green-400' : 'border-red-400'}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                ${r.correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                {r.correct ? '答对' : '答错'}
              </span>
              <span className="text-xs text-gray-400">{r.question.type === 'choice' ? '单选题' : '判断题'} {i + 1}</span>
            </div>
            <div className="text-sm text-gray-800 mb-2 leading-relaxed">{r.question.stem}</div>
            {r.question.images && r.question.images.length > 0 && (
              <div className="flex flex-wrap gap-2 my-2">
                {r.question.images.map((img, i2) => (
                  <img key={i2} src={`/imgs/${img}`} alt={`配图${i2+1}`}
                    className="max-h-32 rounded border border-gray-200 object-contain" />
                ))}
              </div>
            )}
            {r.question.type === 'choice' && r.question.options && (
              <div className="mt-2 space-y-1 text-sm">
                {['A','B','C','D'].filter(l => r.question.options[l] || (r.question.option_images||{})[l]).map(label => {
                  const isCorrectOpt = label === r.question.answer
                  const isUserOpt = label === r.userAnswer
                  let cls = 'text-gray-600'
                  if (isCorrectOpt) cls = 'text-green-700 font-semibold'
                  if (isUserOpt && !isCorrectOpt) cls = 'text-red-600 line-through'
                  return (
                    <div key={label} className={cls}>
                      <span className="font-bold">{label}.</span>
                      {r.question.options[label] && <span className="ml-1">{r.question.options[label]}</span>}
                      {r.question.option_images && r.question.option_images[label] && (
                        <span className="inline-block ml-2">
                          <img src={`/imgs/${r.question.option_images[label]}`} alt={`选项${label}`}
                            className="max-h-10 inline rounded border border-gray-200" />
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            {!r.correct && (
              <div className="text-xs space-y-1 mt-2">
                <div className="text-red-500">你的答案：{r.userAnswer || '未作答'}</div>
                <div className="text-green-600 font-medium">正确答案：{r.question.answer}</div>
              </div>
            )}
          </div>
        ))}
        <button
          onClick={() => onFinish({ correct: correctCount, total: questions.length })}
          className="w-full mt-4 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 active:scale-98 transition">
          完成
        </button>
      </div>
    )
  }

  if (!q) return null

  const progress = `${idx + 1} / ${questions.length}`
  const progressPct = ((idx + 1) / questions.length * 100).toFixed(0)

  // 是否是最后一题
  const isLast = idx === questions.length - 1
  const canNext = userAnswer !== null

  return (
    <div className="max-w-2xl mx-auto p-4">
      {/* 标题栏：标题 + 计时器 */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-gray-700 truncate">{title}</h2>
        <div className="flex items-center gap-3 shrink-0">
          {isExam && <Timer active={timerActive} onTimeUp={() => {}} />}
          <span className="text-sm text-gray-400">{progress}</span>
        </div>
      </div>

      {/* 进度条 */}
      <div className="h-1.5 bg-gray-100 rounded-full mb-4 overflow-hidden">
        <div className="h-full bg-blue-400 rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }} />
      </div>

      {/* 题目卡片 */}
      <div className="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className={`text-xs px-2 py-0.5 rounded-full shrink-0
            ${q.type === 'choice' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
            {q.type === 'choice' ? '单选题' : '判断题'}
          </span>
          {isPractice && (
            <button
              onClick={() => store.toggleFavorite(q)}
              className={`text-xl shrink-0 transition-transform hover:scale-110 active:scale-95
                ${store.isFavorite(q) ? 'text-yellow-400' : 'text-gray-200 hover:text-yellow-300'}`}
              title="收藏">
              ★
            </button>
          )}
        </div>

        <div className="text-base leading-relaxed text-gray-900 my-3">{q.stem}</div>

        {/* 题干配图 */}
        {q.images && q.images.length > 0 && (
          <div className="flex flex-wrap gap-2 my-2">
            {q.images.map((img, i) => (
              <img key={i} src={`/imgs/${img}`} alt={`配图${i+1}`}
                className="max-h-40 rounded-lg border border-gray-200 object-contain" />
            ))}
          </div>
        )}

        {q.type === 'judge' ? (
          <JudgeOptions
            value={userAnswer}
            onChange={handleJudgeChange}
            disabled={isConfirmed}
          />
        ) : (
          <ChoiceOptions
            options={q.options || {}}
            optionImages={q.option_images || {}}
            value={userAnswer}
            onChange={handleChoiceChange}
            disabled={isConfirmed}
            correctAnswer={q.answer}
            showResult={isPractice && isConfirmed}
          />
        )}

        {/* 练习模式：确认后显示反馈 */}
        {isPractice && isConfirmed && (
          <div className={`mt-4 p-3 rounded-xl text-sm
            ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <div className={`font-semibold mb-1 ${isCorrect ? 'text-green-700' : 'text-red-600'}`}>
              {isCorrect ? '✓ 回答正确！' : '✗ 回答错误'}
            </div>
            {!isCorrect && (
              <div className="text-gray-700">
                正确答案：<span className="font-bold text-green-700">
                  {q.answer}
                  {q.type === 'choice' && q.options?.[q.answer] ? `（${q.options[q.answer]}）` : ''}
                </span>
              </div>
            )}
            {!isCorrect && <div className="text-xs text-gray-400 mt-1">已加入错题库</div>}
          </div>
        )}
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-3">
        <button
          onClick={() => setIdx(Math.max(0, idx - 1))}
          disabled={idx === 0}
          className="flex-1 py-3 rounded-xl border-2 border-gray-200 text-gray-500 font-medium
            disabled:opacity-30 hover:border-blue-300 active:scale-98 transition text-sm">
          上一题
        </button>

        {isLast ? (
          isExam ? (
            <button
              onClick={submitExam}
              className="flex-[2] py-3 rounded-xl bg-green-500 text-white font-semibold
                hover:bg-green-600 active:scale-98 transition text-sm">
              交卷
            </button>
          ) : (
            <button
              onClick={() => onFinish({})}
              className="flex-[2] py-3 rounded-xl bg-green-500 text-white font-semibold
                hover:bg-green-600 active:scale-98 transition text-sm">
              完成本套
            </button>
          )
        ) : (
          <button
            onClick={() => setIdx(idx + 1)}
            disabled={!canNext && isPractice}
            className={`flex-[2] py-3 rounded-xl font-semibold active:scale-98 transition text-sm
              ${canNext || isExam
                ? 'bg-blue-500 text-white hover:bg-blue-600'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
            下一题
          </button>
        )}
      </div>

      {/* 题号导航面板 */}
      <QuestionNav
        questions={questions}
        answers={answers}
        submitted={submitted}
        currentIdx={idx}
        onJump={i => setIdx(i)}
        mode={mode}
      />

      {/* 考试模式提示 */}
      {isExam && (
        <div className="mt-3 text-center text-xs text-gray-400">
          考试模式：提交前不显示对错
        </div>
      )}
    </div>
  )
}
