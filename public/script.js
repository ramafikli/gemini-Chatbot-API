document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');
    const themeToggle = document.getElementById('theme-toggle');
    const body = document.body;

    let conversationHistory = [];

    // Theme toggling
    const applyTheme = (theme) => {
        if (theme === 'dark') {
            body.classList.add('dark-mode');
        } else {
            body.classList.remove('dark-mode');
        }
    };

    themeToggle.addEventListener('click', () => {
        const isDarkMode = body.classList.toggle('dark-mode');
        localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    });

    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);


    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const userMessage = userInput.value.trim();
        if (!userMessage) {
            return;
        }

        addMessageToChatBox('user', userMessage);
        conversationHistory.push({ role: 'user', text: userMessage });
        userInput.value = '';

        const thinkingMessage = addMessageToChatBox('bot', 'Thinking...');

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    conversation: conversationHistory
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to get response from server.');
            }

            const data = await response.json();

            if (data && data.result) {
                thinkingMessage.innerHTML = formatBotMessage(data.result);
                conversationHistory.push({ role: 'model', text: data.result });
            } else {
                throw new Error('Sorry, no response received.');
            }

        } catch (error) {
            thinkingMessage.textContent = error.message;
            conversationHistory.pop();
        }
    });

    function addMessageToChatBox(role, text) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', `${role}-message`);

        if (role === 'bot') {
            // Use innerHTML for bot messages to render formatted text
            messageElement.innerHTML = formatBotMessage(text);
        } else {
            // Use textContent for user messages to prevent HTML injection
            messageElement.textContent = text;
        }

        chatBox.appendChild(messageElement);
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageElement;
    }

    function formatBotMessage(text) {
        // First, handle simple text like "Thinking..."
        if (!text.includes('\n') && !text.includes('**')) {
            return text;
        }

        // Process paragraphs and formatting
        const paragraphs = text.split(/\n\s*\n/);

        return paragraphs.map(paragraph => {
            let html = paragraph.trim();

            // Handle horizontal rule which might be a paragraph on its own
            if (html === '---') {
                return '<hr>';
            }

            // Convert **bold** to <strong>
            html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            
            // Convert single newlines within a paragraph to <br>
            html = html.replace(/\n/g, '<br>');

            return `<p>${html}</p>`;
        }).join('');
    }
});