/**
 * AI Study Planner Heuristic Engine & Simulated AI Study Coach
 */

// Generate a study plan based on user preferences
export function generateStudyPlan(subjectsArray, dailyHours, intensity, technique, examDateStr) {
    if (!subjectsArray || subjectsArray.length === 0) {
        subjectsArray = ['General Study'];
    }
    
    // Parse hours to number
    const totalHours = parseFloat(dailyHours) || 2;
    
    // Determine number of days to schedule (up to 7 days, or remaining days to exam)
    let daysToSchedule = 7;
    if (examDateStr) {
        const examDate = new Date(examDateStr);
        examDate.setHours(0,0,0,0);
        const today = new Date();
        today.setHours(0,0,0,0);
        const diffTime = examDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 0 && diffDays < 7) {
            daysToSchedule = diffDays;
        }
    }
    
    // Map study techniques to block dimensions
    // study: study block minutes, break: break minutes
    const techniqueConfig = {
        'pomodoro': { study: 25, break: 5, description: 'Pomodoro (25m study + 5m break)' },
        'spaced-repetition': { study: 45, break: 15, description: 'Spaced Repetition (45m study + 15m review/break)' },
        'feynman': { study: 50, break: 10, description: 'Feynman Technique (50m study/teaching + 10m review)' },
        'block': { study: 90, break: 15, description: 'Deep Work Block (90m focus + 15m rest)' }
    };
    
    const config = techniqueConfig[technique] || techniqueConfig['pomodoro'];
    
    // Total study minutes available per day
    const dailyMinutes = totalHours * 60;
    
    // Cycle duration (study block + break block)
    const cycleMinutes = config.study + config.break;
    
    // Number of study cycles per day
    const cyclesPerDay = Math.max(1, Math.floor(dailyMinutes / cycleMinutes));
    
    // Activities based on subjects for realism
    const activitiesDb = {
        'mathematics': [
            { act: 'Solve practice problems & formula derivation', note: 'Focus on understanding concepts, not memorizing.' },
            { act: 'Complete a timed practice exam section', note: 'Simulate exam conditions to build speed and accuracy.' },
            { act: 'Feynman check: Explain a difficult formula to a blank sheet', note: 'Identify gaps in logical reasoning.' }
        ],
        'physics': [
            { act: 'Derive equations and work on kinematics/dynamics problems', note: 'Visualize forces and draw free-body diagrams.' },
            { act: 'Review core concepts and laboratory experiments notes', note: 'Connect theory to experimental setups.' }
        ],
        'chemistry': [
            { act: 'Practice chemical equation balancing & reaction mechanism tracing', note: 'Draw structures step-by-step.' },
            { act: 'Active recall of functional groups and molecular geometries', note: 'Use spaced retrieval cards.' }
        ],
        'biology': [
            { act: 'Create detailed anatomical mind maps & label biological diagrams', note: 'Focus on systems interactions.' },
            { act: 'Active recall quiz on vocabulary & metabolic pathways', note: 'Do a quick review session before sleeping.' }
        ],
        'computer science': [
            { act: 'Write code snippets & perform dry runs of algorithms', note: 'Trace variable values step-by-step on paper.' },
            { act: 'Review data structures & practice complexity analysis', note: 'Solve a mock interview challenge.' }
        ],
        'history': [
            { act: 'Build historical timelines and connect cause-and-effect vectors', note: 'Analyze why events occurred, not just dates.' },
            { act: 'Draft practice essay outlines on core historical topics', note: 'Structure arguments with primary source citations.' }
        ],
        'literature': [
            { act: 'Annotate key texts & construct comparative theme matrices', note: 'Focus on author motifs and character arcs.' },
            { act: 'Practice essay writing and thesis statement generation', note: 'Build high-scoring thesis structures.' }
        ],
        'languages': [
            { act: 'Interactive conversation practice or active listening logs', note: 'Immerse in native-speaker audio.' },
            { act: 'Vocabulary flashcard deck run & grammar exercise drills', note: 'Focus on spaced repetition review.' }
        ],
        'default': [
            { act: 'Review active study notes & write chapter summaries', note: 'Synthesize details in your own words.' },
            { act: 'Create custom flashcards & run active recall tests', note: 'Test yourself rather than re-reading.' },
            { act: 'Solve past exam questions and map errors to topics', note: 'Keep a log of mistakes to review later.' }
        ]
    };
    
    const daysName = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    // Helper to match subject to activity db
    function getActivity(subj, idx) {
        const cleanSubj = subj.toLowerCase().trim();
        let match = activitiesDb['default'];
        
        // Find partial match
        for (const key in activitiesDb) {
            if (cleanSubj.includes(key)) {
                match = activitiesDb[key];
                break;
            }
        }
        
        return match[idx % match.length];
    }
    
    const schedule = [];
    let currentDayIndex = new Date().getDay(); // start from current day of the week
    
    for (let dayOffset = 0; dayOffset < daysToSchedule; dayOffset++) {
        const dayName = daysName[(currentDayIndex - 1 + dayOffset + 7) % 7];
        
        // Date offset calculator
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + dayOffset);
        const dateString = targetDate.toISOString().split('T')[0];
        
        const dayBlocks = [];
        let runningMinutes = 540; // start study at 9:00 AM (540 mins from midnight)
        
        for (let cycle = 0; cycle < cyclesPerDay; cycle++) {
            // Select subject round-robin
            const subject = subjectsArray[(cycle + dayOffset) % subjectsArray.length];
            const activityObj = getActivity(subject, cycle + dayOffset);
            
            // Start time format
            const startH = Math.floor(runningMinutes / 60);
            const startM = runningMinutes % 60;
            const startTimeStr = `${startH.toString().padStart(2, '0')}:${startM.toString().padStart(2, '0')}`;
            
            // Study Block
            runningMinutes += config.study;
            const endStudyH = Math.floor(runningMinutes / 60);
            const endStudyM = runningMinutes % 60;
            const endStudyTimeStr = `${endStudyH.toString().padStart(2, '0')}:${endStudyM.toString().padStart(2, '0')}`;
            
            dayBlocks.push({
                type: 'study',
                subject: subject,
                time: `${startTimeStr} - ${endStudyTimeStr}`,
                duration: config.study,
                activity: activityObj.act,
                notes: activityObj.note,
                rawDate: dateString
            });
            
            // Break Block
            const breakStartStr = endStudyTimeStr;
            runningMinutes += config.break;
            const endBreakH = Math.floor(runningMinutes / 60);
            const endBreakM = runningMinutes % 60;
            const endBreakTimeStr = `${endBreakH.toString().padStart(2, '0')}:${endBreakM.toString().padStart(2, '0')}`;
            
            dayBlocks.push({
                type: 'break',
                subject: 'Rest & Refresh',
                time: `${breakStartStr} - ${endBreakTimeStr}`,
                duration: config.break,
                activity: 'Take a screen break, stretch, drink water, or take a short walk.',
                notes: 'Resting is crucial for information consolidation!',
                rawDate: dateString
            });
        }
        
        schedule.push({
            dayName: dayName,
            date: dateString,
            blocks: dayBlocks
        });
    }
    
    return {
        technique: config.description,
        intensity: intensity,
        dailyHours: totalHours,
        days: schedule
    };
}

// AI Study Coach Chat responses simulator
export function getSimulatedCoachResponse(message, tasksList = []) {
    const text = message.toLowerCase().trim();
    
    // Quick tasks parsing for context awareness
    const pendingTasks = tasksList.filter(t => !t.completed);
    const highPriorityTasks = pendingTasks.filter(t => t.priority === 'high');
    const overdueTasks = tasksList.filter(t => {
        if (t.completed || !t.deadline) return false;
        return new Date(t.deadline) < new Date().setHours(0,0,0,0);
    });
    
    // Responses Database
    
    // Feynman Technique details
    if (text.includes('feynman')) {
        return `
### 🧠 The Feynman Technique
This technique is named after the Nobel Prize physicist Richard Feynman and relies on explaining complex topics in simple terms to find knowledge gaps.

**Here is the 4-step framework:**
1. **Choose a Concept:** Pick the subject you want to understand (e.g., *Integration by parts* or *Promises in JS*).
2. **Teach it to a Child:** Write an explanation of the topic as if you were teaching it to a 10-year-old. Avoid technical jargon; use simple analogies.
3. **Identify Gaps:** Look at your explanation. Where did you struggle, use buzzwords, or get stuck? Go back to your study materials to fill in those specific holes.
4. **Simplify & Review:** Refine your explanation until it flows simply and clearly. Read it aloud to ensure it contains zero friction.

*Tip: You can use the **AI Scheduler** set to the **Feynman Technique** option to break your study blocks down into Feynman cycles!*
        `;
    }
    
    // Pomodoro details
    if (text.includes('pomodoro')) {
        return `
### ⏱️ The Pomodoro Technique
The Pomodoro Technique is a time-management method that uses a timer to break work down into intervals, separated by short breaks.

**How it works:**
1. Select one task to focus on.
2. Set a timer for **25 minutes** and work with absolute focus.
3. When the timer rings, check off one Pomodoro and take a **5-minute break** (stretch, walk, hydrate).
4. Repeat this 4 times.
5. After 4 cycles, take a longer **15-30 minute break** to recharge.

**Why it works:**
It keeps your brain fresh and prevents cognitive fatigue by scheduling rest *before* you are exhausted.
        `;
    }

    // Active Recall & Spaced Repetition details
    if (text.includes('recall') || text.includes('repetition') || text.includes('spaced') || text.includes('flashcard')) {
        return `
### ⚡ Active Recall & Spaced Repetition
These are the gold standards of cognitive science for long-term memory retrieval.

*   **Active Recall**: Instead of re-reading a textbook (passive learning), force your brain to retrieve the information. Test yourself using flashcards, practice questions, or writing everything you remember on a blank page.
*   **Spaced Repetition**: Review the material at expanding intervals (e.g., 1 day later, then 3 days, then 7 days, then 14 days). This fights the **Forgetting Curve** and locks concepts into long-term storage.

**Action Plan:**
Create flashcards for your hardest subjects today. Review them once a day for 4 days, then skip to every other day. You will see a massive leap in memory!
        `;
    }

    // Procrastination advice
    if (text.includes('procrastinat') || text.includes('lazy') || text.includes('start') || text.includes('focus')) {
        return `
### 🚀 Overcoming Procrastination (The 5-Minute Rule)
When you feel overwhelmed or unmotivated, the friction to start is the highest. Use the **5-Minute Rule**:

1. Tell yourself you will work on your most important task for **just 5 minutes**.
2. If you want to stop after 5 minutes, you have permission to stop.
3. **The Secret:** 80% of the time, once you start, the momentum carries you forward, and you will want to keep going.

${highPriorityTasks.length > 0 ? `
Looking at your board, you have a **High Priority** task: **"${highPriorityTasks[0].title}"**. 
Why not try the 5-Minute Rule on this task right now? Turn off your phone notifications, set a timer for 5 minutes, and write just one sentence or solve one problem. You've got this!` : 'Try applying this to your next study block on your schedule!'}
        `;
    }

    // Ask about schedule / what to study
    if (text.includes('study first') || text.includes('what to study') || text.includes('priorit') || text.includes('tasks')) {
        if (overdueTasks.length > 0) {
            return `
### 🚨 Immediate Priorities (Overdue Tasks)
You have **${overdueTasks.length} overdue task(s)** that need immediate attention:

${overdueTasks.slice(0, 3).map(t => `- **${t.title}** (Subject: ${t.subject || 'General'}, Priority: **${t.priority}**)`).join('\n')}

I highly recommend clearing these overdue items first to alleviate stress and reset your study momentum. Let's block out 1-2 hours today just for these.
            `;
        }
        
        if (highPriorityTasks.length > 0) {
            return `
### 🎯 High-Impact Study Priority
Your primary focus should be your pending **High Priority** tasks:

${highPriorityTasks.slice(0, 3).map(t => `- **${t.title}** (Due: ${t.deadline ? new Date(t.deadline).toLocaleDateString() : 'No deadline'})`).join('\n')}

**My Recommendation:**
Work on the task with the nearest deadline. Break it down into 3 smaller sub-tasks to make it less daunting, and schedule a Pomodoro session for the first sub-task.
            `;
        }
        
        if (pendingTasks.length > 0) {
            return `
### 📝 Current Task List Analysis
You have **${pendingTasks.length} pending tasks** on your board. 

Here is how you can tackle them:
1. Sort your tasks by **Deadline** to identify the most urgent item.
2. Select your top task and work on it for **25 minutes** (1 Pomodoro).
3. If you want to optimize your study block, head over to the **AI Scheduler** tab and generate a structured hourly calendar based on these subjects!
            `;
        }
        
        return `
### 🎉 You are all caught up!
You have no pending tasks on your study board. This is the perfect time to:
1. Go to the **AI Scheduler** and generate a schedule for upcoming subjects.
2. Add a new goal or project using the **Add Task** button.
3. Review notes from previous weeks using active recall.
        `;
    }

    // General Study Tips / Help
    if (text.includes('tip') || text.includes('help') || text.includes('hello') || text.includes('hi') || text.includes('hey')) {
        return `
### 👋 Hello! I'm your AI Study Coach.
I am here to help you study smarter, beat procrastination, and manage your time effectively.

**Here are some topics you can ask me about:**
- \`How to use the Feynman Technique\` 🧠
- \`Explain the Pomodoro method\` ⏱️
- \`Tips for Spaced Repetition and Active Recall\` ⚡
- \`How do I stop procrastinating?\` 🚀
- \`What should I study first?\` 🎯 (I will analyze your real-time task board!)

*What study challenge are you facing today?*
        `;
    }

    // Fallback/Default AI response
    return `
### 💡 Study Coach Response
That is a great question! When preparing for **${subjectsArray && subjectsArray.length > 0 ? subjectsArray.join(', ') : 'exams'}**, structure is your best friend.

**Three immediate steps you can take:**
1. **Reduce Friction:** Prepare all your study materials (notepads, slides, IDE) the night before.
2. **Retrieve, Don't Reread:** Ask yourself questions about this topic and write the answers from memory before looking at notes.
3. **Inject Breaks:** For every 50 minutes of deep study, take a 10-minute break away from screens to rest your prefrontal cortex.

Would you like me to explain a specific study technique (like **Pomodoro** or the **Feynman Technique**) to help you tackle this?
    `;
}
