import { useEffect, useRef, useState } from 'react';
import { ListTodo, Plus, X } from 'lucide-react';
import { read, save } from './storage';

interface Task { id: string; text: string; done: boolean }
function savedTasks(): Task[] {
  const saved = read<unknown>('moments-tasks', []);
  return Array.isArray(saved) ? saved.filter((task): task is Task =>
    typeof task?.id === 'string' && typeof task?.text === 'string' && typeof task?.done === 'boolean'
  ) : [];
}

export default function TodoList() {
  const [tasks, setTasks] = useState<Task[]>(savedTasks);
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const completed = tasks.filter(task => task.done).length;
  useEffect(() => { save('moments-tasks', tasks); }, [tasks]);

  return <section className="daily-card todo-card" aria-labelledby="todo-title">
    <div className="section-heading"><span id="todo-title"><ListTodo size={18} /> Your little to-do list</span>{tasks.length > 0 && <span className="todo-count" aria-label={`${completed} of ${tasks.length} tasks complete`}>{completed}/{tasks.length}</span>}</div>
    <p className="todo-intro">One little thing at a time.</p>
    <form className="todo-form" onSubmit={event => {
      event.preventDefault();
      if (!text.trim()) return;
      setTasks(items => [...items, { id: crypto.randomUUID(), text: text.trim(), done: false }]);
      setText(''); input.current?.focus();
    }}>
      <input ref={input} aria-label="New task" placeholder="What’s on your mind?" value={text} maxLength={200} onChange={event => setText(event.target.value)} />
      <button type="submit" aria-label="Add task" disabled={!text.trim()}><Plus size={19} /></button>
    </form>
    {tasks.length === 0 ? <p className="todo-empty">A fresh little list. Add your first task above.</p> : <ul className="todo-list">{tasks.map(task => <li key={task.id} className={task.done ? 'task-done' : ''}>
      <label><input type="checkbox" checked={task.done} onChange={() => setTasks(items => items.map(item => item.id === task.id ? { ...item, done: !item.done } : item))} /><span>{task.text}</span></label>
      <button className="icon-button" aria-label={`Remove task: ${task.text}`} onClick={() => setTasks(items => items.filter(item => item.id !== task.id))}><X size={15} /></button>
    </li>)}</ul>}
    {completed > 0 && <button className="text-button todo-clear" onClick={() => setTasks(items => items.filter(task => !task.done))}>Clear completed</button>}
  </section>;
}
