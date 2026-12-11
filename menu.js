// 運動打卡 — 每週菜單（獨立檔案）
// 每週只改這個檔就能換菜單。key 是 JS weekday：0=週日 … 6=週六。
// exercises: [{ id（對應 app.js 動作庫）, sets（組數）, reps（次數/秒數）, rest（組間休息秒數） }]
// day.note：當天備註（顯示在菜單上方）。

window.WORKOUT_MENU = {
  version: "2026-W1",
  weekStart: "2026-12-14",
  days: {
    1: {
      title: "上肢推拉",
      note: "彈力繩放腳下踩穩，動作放慢，感受肌肉發力；每組間休息 45–60 秒。",
      exercises: [
        { id: "press",    sets: 3, reps: "12–15 下",  rest: 60 },
        { id: "row",      sets: 3, reps: "12–15 下",  rest: 60 },
        { id: "curl",     sets: 3, reps: "12–15 下",  rest: 45 },
        { id: "triceps",  sets: 3, reps: "12–15 下",  rest: 45 },
        { id: "facepull", sets: 3, reps: "15 下",     rest: 45 }
      ]
    },
    2: {
      title: "下肢",
      note: "膝蓋對齊腳尖方向，不要內扣；蹲到大腿接近平行就好，不求蹲到底。",
      exercises: [
        { id: "squat",    sets: 3, reps: "12–15 下",  rest: 60 },
        { id: "lunge",    sets: 3, reps: "12 下／邊", rest: 60 },
        { id: "deadlift", sets: 3, reps: "12–15 下",  rest: 60 },
        { id: "bridge",   sets: 3, reps: "15 下",     rest: 45 },
        { id: "calf",     sets: 3, reps: "15 下",     rest: 30 }
      ]
    },
    3: {
      title: "核心",
      note: "核心日不求快，動作穩、呼吸順；棒式撐不住就先降到 20 秒，慢慢加。",
      exercises: [
        { id: "crunch",   sets: 3, reps: "15 下",      rest: 45 },
        { id: "twist",    sets: 3, reps: "20 下",      rest: 45 },
        { id: "deadbug",  sets: 3, reps: "10 下／邊",  rest: 45 },
        { id: "plank",    sets: 3, reps: "30–45 秒",   rest: 45 },
        { id: "sideplank",sets: 3, reps: "30 秒／邊",  rest: 45 }
      ]
    },
    4: {
      title: "全身循環",
      note: "循環日：5 個動作依序做完為一輪，共 2 輪；輪間休息 90 秒，動作間不休息、直接換下一個。",
      exercises: [
        { id: "squatpress", sets: 2, reps: "10–12 下", rest: 0 },
        { id: "row",        sets: 2, reps: "12–15 下", rest: 0 },
        { id: "lunge",      sets: 2, reps: "10 下／邊", rest: 0 },
        { id: "bridge",     sets: 2, reps: "15 下",    rest: 0 },
        { id: "crunch",     sets: 2, reps: "15 下",    rest: 90 }
      ]
    },
    5: {
      title: "上肢＋核心",
      note: "上半身加核心收尾；肩推不要聳肩，脖子放鬆。",
      exercises: [
        { id: "press",    sets: 3, reps: "12–15 下",  rest: 60 },
        { id: "facepull", sets: 3, reps: "15 下",     rest: 45 },
        { id: "curl",     sets: 3, reps: "12–15 下",  rest: 45 },
        { id: "plank",    sets: 3, reps: "30–45 秒",   rest: 45 },
        { id: "twist",    sets: 3, reps: "20 下",      rest: 45 }
      ]
    },
    6: {
      title: "下肢＋拉伸",
      note: "下肢練完接拉伸放鬆；拉伸時不要彈震，停住慢慢呼吸。",
      exercises: [
        { id: "squat",       sets: 3, reps: "12–15 下", rest: 60 },
        { id: "lunge",       sets: 3, reps: "12 下／邊", rest: 60 },
        { id: "calf",        sets: 3, reps: "15 下",    rest: 30 },
        { id: "stretch-ham", sets: 2, reps: "30 秒／邊", rest: 30 },
        { id: "catcow",      sets: 2, reps: "8 次",     rest: 30 }
      ]
    },
    0: {
      title: "休息或輕量拉伸",
      note: "休息日，不用練。今天只做輕拉伸也可以，活動一下就好。",
      exercises: [
        { id: "stretch-neck",     sets: 2, reps: "30 秒／邊", rest: 15 },
        { id: "stretch-shoulder", sets: 2, reps: "30 秒／邊", rest: 15 },
        { id: "stretch-chest",    sets: 2, reps: "30 秒",     rest: 15 },
        { id: "stretch-ham",      sets: 2, reps: "30 秒／邊", rest: 15 }
      ]
    }
  }
};
