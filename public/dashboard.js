import { summarizeProgress } from './dashboard-model.js';
const root=document.querySelector('#dashboard');
const lessons=[...root.querySelectorAll('[data-lesson-id]')].map(el=>({id:el.dataset.lessonId,title:el.dataset.lessonTitle,url:el.href}));
const card=root.querySelector('#dashboard-summary'), greeting=root.querySelector('#dashboard-greeting'), subtitle=root.querySelector('#dashboard-subtitle');
const progressText=root.querySelector('#dashboard-progress-text'), progressBar=root.querySelector('#dashboard-progress-bar'), progressPercent=root.querySelector('#dashboard-percent');
const continueLabel=root.querySelector('#continue-label'), continueTitle=root.querySelector('#continue-title'), continueDescription=root.querySelector('#continue-description'), continueLink=root.querySelector('#continue-link');
const notice=root.querySelector('#dashboard-notice');
function setNotice(text,showSignIn=false){notice.hidden=false;notice.querySelector('p').textContent=text;notice.querySelector('a').hidden=!showSignIn;}
function showAnonymous(){
 greeting.textContent='Your learning dashboard';subtitle.textContent='Explore the curriculum and sign in when you’re ready to save your progress.';
 card.hidden=true;continueLabel.textContent='START HERE';continueTitle.textContent=lessons[0].title;continueDescription.textContent=lessons[0].description || 'Begin with the first lesson in SQL foundations.';continueLink.href=lessons[0].url;continueLink.textContent='Start first lesson →';
 setNotice('Sign in with Google to save completed lessons and pick up where you left off.',true);
}
async function loadDashboard(){
 try{
  const response=await fetch('/api/me',{cache:'no-store'});if(!response.ok)throw new Error('Could not load account');
  const data=await response.json();if(!data.user){showAnonymous();return;}
  const summary=summarizeProgress(lessons,data.progress),done=new Set(data.progress);
  greeting.textContent=`Welcome back, ${data.user.name.split(' ')[0]}`;subtitle.textContent='Your SQL learning, all in one place.';
  card.hidden=false;progressText.textContent=`${summary.count} of ${summary.total} lessons complete`;progressPercent.textContent=`${summary.percent}%`;
  progressBar.style.width=`${summary.percent}%`;const meter=root.querySelector('#dashboard-progress-meter');meter.setAttribute('aria-valuenow',String(summary.percent));
  for(const row of root.querySelectorAll('[data-lesson-id]')){const isDone=done.has(row.dataset.lessonId),state=row.querySelector('.dashboard-lesson-state');state.textContent=isDone?'Completed ✓':'Not completed';state.classList.toggle('done',isDone);}
  if(summary.next){continueLabel.textContent=summary.count?'PICK UP WHERE YOU LEFT OFF':'START YOUR FIRST LESSON';continueTitle.textContent=summary.next.title;continueDescription.textContent=`Lesson ${lessons.findIndex(x=>x.id===summary.next.id)+1} of ${summary.total} · SQL foundations`;continueLink.href=summary.next.url;continueLink.textContent=summary.count?'Continue learning →':'Start learning →';}
  else{continueLabel.textContent='PATH COMPLETED';continueTitle.textContent='You finished SQL foundations';continueDescription.textContent='Revisit any lesson whenever you’d like more practice.';continueLink.href=lessons[0].url;continueLink.textContent='Review the lessons →';}
  notice.hidden=true;
 }catch{card.hidden=true;greeting.textContent='Your learning dashboard';subtitle.textContent='The curriculum is available below.';continueTitle.textContent='SQL foundations';continueDescription.textContent='Start with the first lesson.';continueLink.href=lessons[0].url;continueLink.textContent='Explore lessons →';setNotice('We couldn’t load your account or saved progress. Please refresh to try again.');}
 root.classList.remove('dashboard-loading');
}
loadDashboard();
