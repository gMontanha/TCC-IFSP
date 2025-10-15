// Alternative implementation using Async/Await Flow
class ChatbotAsyncFlow {
    constructor() {
        this.userData = {};
        this.messagesContainer = document.getElementById('messages');
        this.userInput = document.getElementById('user-input');
        this.sendButton = document.getElementById('send-button');
        
        this.start();
    }

    async start() {
        try {
            await this.welcome();
            await this.getName();
            await this.getEmail();
            await this.getService();
            await this.getDate();
            await this.getTime();
            await this.getConfirmation();
            await this.finish();
        } catch (error) {
            console.error('Chatbot flow error:', error);
            this.addMessage('Ocorreu um erro. Por favor, recarregue a página.', 'bot');
        }
    }

    async welcome() {
        this.addMessage(`Bem-vindo ao ${businessName}, localizado em ${businessAddress}.`, 'bot');
    }

    async getName() {
        this.addMessage('Qual é o seu nome?', 'bot');
        const name = await this.waitForTextInput();
        
        if (!name.trim()) {
            this.addMessage('Por favor, digite seu nome.', 'bot');
            return this.getName(); // Recursive retry
        }
        
        this.userData.clientName = name;
    }

    async getEmail() {
        this.addMessage(`Olá, ${this.userData.clientName}! Qual é o seu endereço de email?`, 'bot');
        const email = await this.waitForTextInput();
        
        if (!this.isValidEmail(email)) {
            this.addMessage('Por favor, digite um email válido.', 'bot');
            return this.getEmail(); // Recursive retry
        }
        
        this.userData.clientEmail = email;
    }

    async getService() {
        this.addMessage('Qual serviço você gostaria de agendar? Escolha abaixo:', 'bot');
        const service = await this.waitForSelectInput(
            services.map(s => ({
                value: s.name,
                text: `${s.name} - R$${s.price}`
            }))
        );
        
        this.userData.selectedService = service;
        this.generateAvailableDates();
    }

    async getDate() {
        this.addMessage('Qual dia você gostaria de agendar?', 'bot');
        const weekWord = ["Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado","Domingo"];
        
        const date = await this.waitForSelectInput(
            this.availableDates.map(d => ({
                value: d.number,
                text: `Dia ${d.number} || ${weekWord[d.weekday]}`
            }))
        );
        
        this.userData.selectedDate = date;
    }

    async getTime() {
        this.addMessage(`Selecione um horário disponível para o dia ${this.userData.selectedDate}:`, 'bot');
        await this.loadAvailableTimes();
        
        const time = await this.waitForSelectInput(
            this.availableTimes.map(t => ({
                value: t,
                text: t
            }))
        );
        
        this.userData.selectedTime = time;
    }

    async getConfirmation() {
        this.addMessage(
            `Você gostaria de confirmar o agendamento para ${this.userData.selectedService} no dia ${this.userData.selectedDate} às ${this.userData.selectedTime}? (Digite "sim" ou "não")`,
            'bot'
        );
        
        const confirmation = await this.waitForTextInput();
        
        if (!['sim', 'não', 'nao'].includes(confirmation.toLowerCase())) {
            this.addMessage('Por favor, digite "sim" ou "não".', 'bot');
            return this.getConfirmation(); // Recursive retry
        }
        
        this.userData.clientConfirmation = confirmation.toLowerCase();
    }

    async finish() {
        if (this.userData.clientConfirmation === 'sim') {
            await this.saveAppointment();
        } else {
            this.addMessage('Agendamento cancelado. Se precisar de algo mais, avise!', 'bot');
        }
        
        this.hideInput();
    }

    // Helper methods for input handling
    waitForTextInput() {
        return new Promise((resolve) => {
            this.showTextInput();
            const handler = () => {
                const value = this.userInput.value.trim();
                if (value) {
                    this.addMessage(value, 'user');
                    this.userInput.value = '';
                    this.sendButton.removeEventListener('click', handler);
                    resolve(value);
                }
            };
            this.sendButton.addEventListener('click', handler);
        });
    }

    waitForSelectInput(options) {
        return new Promise((resolve) => {
            const select = this.createSelect(options);
            this.messagesContainer.appendChild(select);
            this.hideInput();
            
            select.addEventListener('change', () => {
                const selectedValue = select.value;
                const selectedText = select.options[select.selectedIndex].textContent;
                
                this.addMessage(selectedText, 'user');
                select.remove();
                resolve(selectedValue);
            });
        });
    }

    createSelect(options) {
        const select = document.createElement('select');
        select.id = 'dynamic-select';
        
        const defaultOption = document.createElement('option');
        defaultOption.textContent = 'Selecione uma opção';
        defaultOption.disabled = true;
        defaultOption.selected = true;
        select.appendChild(defaultOption);

        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option.value;
            optionElement.textContent = option.text;
            select.appendChild(optionElement);
        });

        return select;
    }

    showTextInput() {
        this.userInput.style.display = 'block';
        this.sendButton.style.display = 'block';
        this.userInput.focus();
    }

    hideInput() {
        this.userInput.style.display = 'none';
        this.sendButton.style.display = 'none';
    }

    addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        messageDiv.textContent = text;
        this.messagesContainer.appendChild(messageDiv);
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    // ... other helper methods (generateAvailableDates, loadAvailableTimes, saveAppointment)
}