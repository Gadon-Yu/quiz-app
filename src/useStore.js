/**
 * useStore.js  ——  全局状态 + localStorage 持久化
 *
 * 数据结构（存在 localStorage "quiz_state" 中）：
 * {
 *   practiceProgress: { [suiteId]: 'done'|'partial'|undefined },
 *   wrongBank:        { [level 1/2/3]: [ {suiteId, qid, type, stem, answer, options?} ] }
 *   favoriteBank:     [ {suiteId, qid, type, stem, answer, options?} ]
 * }
 */
import { useState, useCallback } from 'react'

const STORAGE_KEY = 'quiz_state_v1'

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch (_) {}
  return {
    practiceProgress: {},   // suiteId -> 'done'
    wrongBank: { 1: [], 2: [], 3: [] },
    favoriteBank: [],
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

// 生成唯一题目ID，用于去重
export function qKey(q) {
  return `${q.suiteId}-${q.type}-${q.id}`
}

export function useStore() {
  const [state, setState] = useState(loadState)

  const update = useCallback((updater) => {
    setState(prev => {
      const next = updater(prev)
      saveState(next)
      return next
    })
  }, [])

  // 标记套题完成
  const markSuiteDone = useCallback((suiteId) => {
    update(s => ({
      ...s,
      practiceProgress: { ...s.practiceProgress, [suiteId]: 'done' }
    }))
  }, [update])

  // 加入错题库（自动判断层级，最高3级）
  const addWrong = useCallback((question) => {
    update(s => {
      const key = qKey(question)
      // 检查现有层级
      let newLevel = 1
      for (let lv = 3; lv >= 1; lv--) {
        if ((s.wrongBank[lv] || []).some(q => qKey(q) === key)) {
          // 已在该层，升到下一级（最高3）
          newLevel = Math.min(lv + 1, 3)
          break
        }
      }
      // 从所有层级移除旧记录，再加入目标层级
      const newBank = { 1: [], 2: [], 3: [] }
      for (let lv = 1; lv <= 3; lv++) {
        newBank[lv] = (s.wrongBank[lv] || []).filter(q => qKey(q) !== key)
      }
      newBank[newLevel] = [...newBank[newLevel], { ...question }]
      return { ...s, wrongBank: newBank }
    })
  }, [update])

  // 从错题库移除（答对时）
  const removeWrong = useCallback((question) => {
    update(s => {
      const key = qKey(question)
      const newBank = { 1: [], 2: [], 3: [] }
      for (let lv = 1; lv <= 3; lv++) {
        newBank[lv] = (s.wrongBank[lv] || []).filter(q => qKey(q) !== key)
      }
      return { ...s, wrongBank: newBank }
    })
  }, [update])

  // 收藏 / 取消收藏
  const toggleFavorite = useCallback((question) => {
    update(s => {
      const key = qKey(question)
      const exists = s.favoriteBank.some(q => qKey(q) === key)
      const newFav = exists
        ? s.favoriteBank.filter(q => qKey(q) !== key)
        : [...s.favoriteBank, { ...question }]
      return { ...s, favoriteBank: newFav }
    })
  }, [update])

  const isFavorite = useCallback((question) => {
    return state.favoriteBank.some(q => qKey(q) === qKey(question))
  }, [state.favoriteBank])

  // 重置所有数据
  const resetAll = useCallback(() => {
    const fresh = { practiceProgress: {}, wrongBank: { 1: [], 2: [], 3: [] }, favoriteBank: [] }
    saveState(fresh)
    setState(fresh)
  }, [])

  return {
    state,
    markSuiteDone,
    addWrong,
    removeWrong,
    toggleFavorite,
    isFavorite,
    resetAll,
  }
}
