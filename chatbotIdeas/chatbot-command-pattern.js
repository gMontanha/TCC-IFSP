// Alternative implementation using Command Pattern
class ChatbotCommandPattern {
    constructor() {
        this.currentStep = 0;
        this.userData = {};
        this.handlers = this.createHandlers();
        this.start();
    }

    createHandlers() {
        return [
            new WelcomeHandler(this),
            new EmailHandler(this),
            new ServiceHandler(this),
            new DateHandler(this),
            new TimeHandler(this),
            new ConfirmationHandler(this),
            new FinishHandler(this)
        ];
    }

    getCurrentHandler() {
        return this.handlers[this.currentStep];
    }

    nextStep() {
        this.currentStep++;
        if (this.currentStep < this.handlers.length) {
            this.getCurrentHandler().execute();
        }
    }

    start() {
        this.getCurrentHandler().execute();
    }

    handleUserInput(input) {
        this.getCurrentHandler().handleInput(input);
    }
}

// Base Handler class
class StepHandler {
    constructor(chatbot) {
        this.chatbot = chatbot;
    }

    execute() {
        // Override in subclasses
    }

    handleInput(input) {
        // Override in subclasses
    }

    addMessage(text, sender) {
        // Message adding logic
    }
}

// Specific handlers
class WelcomeHandler extends StepHandler {
    execute() {
        this.addMessage(`Bem-vindo ao ${businessName}!`, 'bot');
        this.addMessage('Qual é o seu nome?', 'bot');
    }

    handleInput(input) {
        if (input.trim()) {
            this.chatbot.userData.clientName = input;
            this.chatbot.nextStep();
        }
    }
}

class EmailHandler extends StepHandler {
    execute() {
        this.addMessage(`Olá, ${this.chatbot.userData.clientName}! Qual é o seu email?`, 'bot');
    }

    handleInput(input) {
        if (this.isValidEmail(input)) {
            this.chatbot.userData.clientEmail = input;
            this.chatbot.nextStep();
        } else {
            this.addMessage('Por favor, digite um email válido.', 'bot');
        }
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }
}

// ... other handlers