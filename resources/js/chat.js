import Pusher from 'pusher-js';

const { key, host, port, csrf, storeUrl, me } = window.chat;

const list = document.getElementById('messages');
const scroller = document.getElementById('scroller');
const empty = document.getElementById('empty');
const newMessages = document.getElementById('new-messages');
const connection = document.getElementById('connection');
const typing = document.getElementById('typing');
const members = document.getElementById('members');
const membersInline = document.getElementById('members-inline');
const onlineCount = document.getElementById('online-count');
const form = document.getElementById('composer');
const body = document.getElementById('body');
const send = document.getElementById('send');
const counter = document.getElementById('counter');
const error = document.getElementById('error');

const colors = ['bg-sky-500', 'bg-emerald-500', 'bg-violet-500', 'bg-rose-500', 'bg-indigo-500', 'bg-amber-500'];

function avatar(name, size = 'h-8 w-8 text-xs') {
    const el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');
    el.className = `${size} ${colors[name.length % colors.length]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white`;
    el.textContent = name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    return el;
}

function clock(date) {
    return new Date(date).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
}

// Messages

let last = null;

function nearBottom() {
    return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
}

function scrollToBottom() {
    scroller.scrollTop = scroller.scrollHeight;
    newMessages.classList.add('hidden');
}

function addMessage(message) {
    const mine = message.userId === me;
    const follows = last && last.userId === message.userId && message.at - last.at < 5 * 60 * 1000;
    const stick = mine || nearBottom();

    let group = list.lastElementChild;
    if (!follows) {
        group = document.createElement('li');
        group.className = `flex gap-3 ${mine ? 'flex-row-reverse' : ''}`;
        const side = document.createElement('div');
        side.className = 'w-8 shrink-0';
        if (!mine) side.append(avatar(message.name));
        const column = document.createElement('div');
        column.className = `flex min-w-0 flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`;
        if (!mine) {
            const name = document.createElement('p');
            name.className = 'text-sm font-semibold text-gray-900';
            name.textContent = message.name;
            column.append(name);
        }
        group.append(side, column);
        list.append(group);
    }

    const row = document.createElement('div');
    row.className = `group flex max-w-[min(36rem,85%)] items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`;
    row.tabIndex = 0;
    const bubble = document.createElement('p');
    bubble.className = mine
        ? 'whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-emerald-600 px-4 py-2 text-white'
        : 'whitespace-pre-wrap break-words rounded-2xl rounded-tl-md bg-gray-100 px-4 py-2 text-gray-900';
    bubble.textContent = message.body;
    const time = document.createElement('time');
    time.className = 'shrink-0 text-xs text-gray-400 opacity-0 transition group-hover:opacity-100 group-focus:opacity-100';
    time.dateTime = new Date(message.at).toISOString();
    time.textContent = clock(message.at);
    row.append(bubble, time);
    group.lastElementChild.append(row);

    last = message;
    empty.classList.add('hidden');
    empty.classList.remove('flex');
    if (stick) scrollToBottom();
    else newMessages.classList.remove('hidden');
}

for (const m of window.chat.messages ?? []) {
    addMessage({ userId: m.user_id, name: m.user.name, body: m.body, at: Date.parse(m.created_at) });
}
if (!last) {
    empty.classList.remove('hidden');
    empty.classList.add('flex');
}
scrollToBottom();

newMessages.addEventListener('click', scrollToBottom);
scroller.addEventListener('scroll', () => {
    if (nearBottom()) newMessages.classList.add('hidden');
});

// The connection

let room = null;

const pusher = new Pusher(key, {
    wsHost: host,
    wsPort: port,
    forceTLS: false,
    enabledTransports: ['ws'],
    cluster: '',
    channelAuthorization: {
        endpoint: '/broadcasting/auth',
        transport: 'ajax',
        headers: { 'X-CSRF-TOKEN': csrf },
    },
});

const states = {
    connected: ['Connected', 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
    connecting: ['Connecting…', 'bg-amber-50 text-amber-700 ring-amber-200'],
    offline: ['Reconnecting…', 'bg-red-50 text-red-700 ring-red-200'],
};

function showState(name) {
    const [label, color] = states[name];
    connection.className = `inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1 ${color}`;
    connection.lastElementChild.textContent = label;
    const ready = name === 'connected' && room?.subscribed === true;
    body.disabled = !ready;
    members.classList.toggle('opacity-40', name !== 'connected');
    send.disabled = !ready || body.value.trim() === '';
    if (ready && document.activeElement === document.body) body.focus();
}

pusher.connection.bind('state_change', ({ current }) => {
    showState(current === 'connected' ? 'connected' : current === 'connecting' || current === 'initialized' ? 'connecting' : 'offline');
});

// Leave the room when the page is left, and start afresh when it is back.
window.addEventListener('pagehide', () => pusher.disconnect());
window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
});

room = pusher.subscribe('presence-chat');

function showMembers() {
    const people = [];
    room.members.each((member) => people.push({ id: Number(member.id), name: member.info.name }));
    people.sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : a.name.localeCompare(b.name)));

    members.replaceChildren(...people.map((person) => {
        const item = document.createElement('li');
        item.className = 'flex items-center gap-3 text-sm text-gray-700';
        const pic = document.createElement('span');
        pic.className = 'relative';
        const dot = document.createElement('span');
        dot.className = 'absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white';
        pic.append(avatar(person.name), dot);
        const name = document.createElement('span');
        name.className = 'truncate font-medium';
        name.textContent = person.id === me ? `${person.name} (you)` : person.name;
        item.append(pic, name);
        return item;
    }));
    onlineCount.textContent = people.length;
    membersInline.textContent = `${people.length} online: ${people.map((p) => p.name).join(', ')}`;
}

room.bind('pusher:subscription_succeeded', () => {
    showMembers();
    showState('connected');
});
room.bind('pusher:member_added', showMembers);
room.bind('pusher:member_removed', showMembers);
room.bind('pusher:subscription_error', () => {
    error.textContent = 'Could not join the room. Reload the page to try again.';
});

room.bind('message.sent', (m) => {
    stopTyping(m.user_id);
    addMessage({ userId: m.user_id, name: m.name, body: m.body, at: Date.parse(m.sent_at) });
});

// Who is typing

const typists = new Map();

function showTyping() {
    const names = [...typists.keys()];
    if (names.length === 0) {
        typing.replaceChildren();
        return;
    }
    const dots = document.createElement('span');
    dots.className = 'flex gap-1';
    dots.setAttribute('aria-hidden', 'true');
    for (const delay of ['0ms', '150ms', '300ms']) {
        const dot = document.createElement('span');
        dot.className = 'h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400';
        dot.style.animationDelay = delay;
        dots.append(dot);
    }
    const text = names.length === 1 ? `${names[0]} is typing` : `${names.join(' and ')} are typing`;
    typing.replaceChildren(dots, text);
}

function stopTyping(userId) {
    for (const [name, entry] of typists) {
        if (entry.userId === userId) {
            clearTimeout(entry.timer);
            typists.delete(name);
        }
    }
    showTyping();
}

room.bind('client-typing', (data, meta) => {
    const member = room.members.get(meta.user_id);
    const name = member ? member.info.name : 'Someone';
    clearTimeout(typists.get(name)?.timer);
    typists.set(name, {
        userId: Number(meta.user_id),
        timer: setTimeout(() => stopTyping(Number(meta.user_id)), 3000),
    });
    showTyping();
});

// Sending

let lastTyping = 0;

body.addEventListener('input', () => {
    const left = 500 - body.value.length;
    counter.textContent = left <= 100 ? `${left} characters left` : '';
    send.disabled = body.disabled || body.value.trim() === '';
    error.textContent = '';
    if (room?.subscribed && Date.now() - lastTyping > 2000) {
        room.trigger('client-typing', {});
        lastTyping = Date.now();
    }
});

body.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
    }
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = body.value.trim();
    if (text === '' || send.disabled) return;
    send.disabled = true;
    const response = await fetch(storeUrl, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrf,
            'X-Socket-ID': pusher.connection.socket_id,
        },
        body: JSON.stringify({ body: text }),
    });
    if (!response.ok) {
        error.textContent = `The message was not sent (${response.status}). Try again.`;
        send.disabled = false;
        return;
    }
    const m = await response.json();
    addMessage({ userId: m.user_id, name: m.name, body: m.body, at: Date.parse(m.sent_at) });
    body.value = '';
    counter.textContent = '';
    lastTyping = 0;
    body.focus();
});
