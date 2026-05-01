/**
 * App.jsx  ——  主路由与页面
 */
import { useState, useMemo } from 'react'
import quizData from './quiz_data.json'
import { useStore, qKey } from './useStore'
import QuizSession from './QuizSession'

// 辅助：把套题中的题目附上 suiteId
function flattenSuite(suite) {
  const suiteNo = suite.suite
  const choices = suite.choices.map(q => ({ ...q, suiteId: suiteNo }))
  const judges = suite.judges.map(q => ({ ...q, suiteId: suiteNo }))
  return [...choices, ...judges]
}

// 随机打乱数组
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// 从总题库随机抽题：10选择 + 5判断
function randomDraw() {
  const allChoices = quizData.flatMap(s => s.choices.map(q => ({ ...q, suiteId: s.suite })))
  const allJudges = quizData.flatMap(s => s.judges.map(q => ({ ...q, suiteId: s.suite })))
  const chosen = shuffle(allChoices).slice(0, 10)
  const judged = shuffle(allJudges).slice(0, 5)
  return [...chosen, ...judged]
}

// ===== 首页 =====
function HomePage({ onNav }) {
  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <div className="text-5xl mb-3">📱</div>
        <h1 className="text-2xl font-bold text-gray-800">信息科技题库</h1>
        <p className="text-gray-400 text-sm mt-1">初中机考专项练习系统</p>
      </div>
      <div className="space-y-3">
        {[
          { id: 'practice', icon: '📚', label: '练习模式', desc: '按套题顺序或自选练习，实时反馈' },
          { id: 'compose',  icon: '🎲', label: '组题模式', desc: '随机抽取15道题组成新套题练习' },
          { id: 'exam',     icon: '📝', label: '考试模式', desc: '模拟考试，交卷后统一显示结果' },
          { id: 'wrong',    icon: '❌', label: '错题库',   desc: '专项攻克错题，分3个等级' },
          { id: 'favorite', icon: '⭐', label: '收藏库',   desc: '练习中收藏的好题' },
        ].map(item => (
          <button key={item.id}
            onClick={() => onNav(item.id)}
            className="w-full flex items-center gap-4 bg-white rounded-2xl shadow-sm px-5 py-4
              hover:shadow-md hover:-translate-y-0.5 active:scale-98 transition-all">
            <span className="text-2xl">{item.icon}</span>
            <div className="text-left flex-1">
              <div className="font-semibold text-gray-800">{item.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{item.desc}</div>
            </div>
            <span className="text-gray-300 text-lg">›</span>
          </button>
        ))}
      </div>

      <div className="text-center text-xs text-gray-400 mt-8 space-y-1">
        <div>开发制作：乔迪斯代迪</div>
        <div>测试校验：郁乔迪</div>
        <div>特别感谢：育才中学2024级26班全体师生</div>
      </div>
    </div>
  )
}

// ===== 练习模式 - 套题选择 =====
function PracticeSelect({ store, onSelectSuite, onBack }) {
  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="text-blue-500 text-base">‹ 返回</button>
        <h2 className="text-lg font-bold text-gray-800">选择练习套题</h2>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {quizData.map(suite => {
          const suiteNo = suite.suite
          const done = store.state.practiceProgress[suiteNo] === 'done'
          return (
            <button key={suiteNo}
              onClick={() => onSelectSuite(suiteNo)}
              className={`aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-medium
                transition-all hover:scale-105 active:scale-95
                ${done
                  ? 'bg-green-100 text-green-700 border-2 border-green-300'
                  : 'bg-white text-gray-700 shadow-sm hover:shadow border-2 border-transparent'}`}>
              <span className="text-base font-bold">{suiteNo}</span>
              <span className="text-xs mt-0.5">{done ? '已完成' : '待练习'}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-4 text-xs text-gray-400 text-center">
        已完成 {Object.values(store.state.practiceProgress).filter(v => v === 'done').length} / {quizData.length} 套
      </div>
    </div>
  )
}

// ===== 错题库页面 =====
function WrongBankPage({ store, onBack }) {
  const [activeLv, setActiveLv] = useState(1)
  const [currentSession, setCurrentSession] = useState(null)

  if (currentSession) {
    return (
      <QuizSession
        questions={currentSession.questions}
        mode="practice"
        title={`错题练习 · ${currentSession.label}`}
        store={store}
        onFinish={() => setCurrentSession(null)}
      />
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="text-blue-500 text-base">‹ 返回</button>
        <h2 className="text-lg font-bold text-gray-800">错题库</h2>
      </div>

      <div className="flex gap-2 mb-4">
        {[1, 2, 3].map(lv => (
          <button key={lv}
            onClick={() => setActiveLv(lv)}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all
              ${activeLv === lv ? 'bg-red-500 text-white' : 'bg-white text-gray-600 shadow-sm hover:bg-red-50'}`}>
            {['一', '二', '三'][lv - 1]}级错题
            <span className="ml-1 text-xs">
              ({(store.state.wrongBank[lv] || []).length})
            </span>
          </button>
        ))}
      </div>

      {(store.state.wrongBank[activeLv] || []).length === 0 ? (
        <div className="text-center py-16 text-gray-300">
          <div className="text-4xl mb-3">🎉</div>
          <div>暂无{['一', '二', '三'][activeLv - 1]}级错题</div>
        </div>
      ) : (
        <>
          <div className="space-y-2 mb-4 max-h-96 overflow-y-auto">
            {(store.state.wrongBank[activeLv] || []).map(q => (
              <div key={qKey(q)} className="bg-white rounded-xl p-3 shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full
                    ${q.type === 'choice' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
                    {q.type === 'choice' ? '单选' : '判断'}
                  </span>
                  <span className="text-xs text-gray-400">第{q.suiteId}套</span>
                </div>
                <div className="text-sm text-gray-700 leading-relaxed line-clamp-2">{q.stem}</div>
              </div>
            ))}
          </div>
          <button
            onClick={() => setCurrentSession({
              questions: store.state.wrongBank[activeLv],
              label: `第${['一', '二', '三'][activeLv - 1]}级`
            })}
            className="w-full py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition">
            开始练习（{(store.state.wrongBank[activeLv] || []).length}题）
          </button>
        </>
      )}
    </div>
  )
}

// ===== 收藏库页面 =====
function FavoritePage({ store, onBack }) {
  const [sessionActive, setSessionActive] = useState(false)

  if (sessionActive) {
    return (
      <QuizSession
        questions={store.state.favoriteBank}
        mode="practice"
        title="收藏题练习"
        store={store}
        onFinish={() => setSessionActive(false)}
      />
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="text-blue-500 text-base">‹ 返回</button>
        <h2 className="text-lg font-bold text-gray-800">收藏库</h2>
      </div>

      {store.state.favoriteBank.length === 0 ? (
        <div className="text-center py-16 text-gray-300">
          <div className="text-4xl mb-3">⭐</div>
          <div>还没有收藏任何题目</div>
          <div className="text-xs mt-1">练习时点击 ★ 按钮收藏</div>
        </div>
      ) : (
        <>
          <div className="space-y-2 mb-4 max-h-96 overflow-y-auto">
            {store.state.favoriteBank.map(q => (
              <div key={qKey(q)} className="bg-white rounded-xl p-3 shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full
                      ${q.type === 'choice' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'}`}>
                      {q.type === 'choice' ? '单选' : '判断'}
                    </span>
                    <span className="text-xs text-gray-400">第{q.suiteId}套</span>
                  </div>
                  <button
                    onClick={() => store.toggleFavorite(q)}
                    className="text-yellow-400 hover:text-gray-300 transition text-lg">★</button>
                </div>
                <div className="text-sm text-gray-700 leading-relaxed line-clamp-2">{q.stem}</div>
              </div>
            ))}
          </div>
          <button
            onClick={() => setSessionActive(true)}
            className="w-full py-3 bg-yellow-500 text-white rounded-xl font-semibold hover:bg-yellow-600 transition">
            开始练习（{store.state.favoriteBank.length}题）
          </button>
        </>
      )}
    </div>
  )
}

// ===== 主应用 =====
export default function App() {
  const store = useStore()
  const [page, setPage] = useState('home') // home|practiceSelect|practicing|compose|exam|wrong|favorite
  const [sessionConfig, setSessionConfig] = useState(null)

  function goHome() { setPage('home'); setSessionConfig(null) }

  function startSuitePractice(suiteNo) {
    const suite = quizData.find(s => s.suite === suiteNo)
    const questions = flattenSuite(suite)
    setSessionConfig({
      questions,
      mode: 'practice',
      title: `第${suiteNo}套练习`,
      suiteId: suiteNo,
    })
    setPage('session')
  }

  function startCompose() {
    const questions = randomDraw()
    setSessionConfig({
      questions,
      mode: 'compose',
      title: '组题模式',
      suiteId: null,
    })
    setPage('session')
  }

  function startExam() {
    const questions = randomDraw()
    setSessionConfig({
      questions,
      mode: 'exam',
      title: '模拟考试',
      suiteId: null,
    })
    setPage('session')
  }

  function handleSessionFinish() {
    if (sessionConfig?.suiteId) {
      store.markSuiteDone(sessionConfig.suiteId)
    }
    goHome()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* 顶部状态栏占位 */}
      <div className="h-safe-top" />

      {page === 'home' && (
        <HomePage onNav={p => {
          if (p === 'practice') setPage('practiceSelect')
          else if (p === 'compose') startCompose()
          else if (p === 'exam') startExam()
          else if (p === 'wrong') setPage('wrong')
          else if (p === 'favorite') setPage('favorite')
        }} />
      )}

      {page === 'practiceSelect' && (
        <PracticeSelect
          store={store}
          onSelectSuite={startSuitePractice}
          onBack={goHome}
        />
      )}

      {page === 'session' && sessionConfig && (
        <div>
          <div className="max-w-2xl mx-auto px-4 pt-4 pb-1 flex items-center">
            <button onClick={goHome} className="text-blue-500 text-base mr-3">‹ 退出</button>
            <span className="text-sm text-gray-500">
              {sessionConfig.mode === 'exam' ? '⚠️ 考试模式：提交前不显示对错' : ''}
            </span>
          </div>
          <QuizSession
            questions={sessionConfig.questions}
            mode={sessionConfig.mode}
            title={sessionConfig.title}
            store={store}
            suiteId={sessionConfig.suiteId}
            onFinish={handleSessionFinish}
          />
        </div>
      )}

      {page === 'wrong' && <WrongBankPage store={store} onBack={goHome} />}
      {page === 'favorite' && <FavoritePage store={store} onBack={goHome} />}
    </div>
  )
}
