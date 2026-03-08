class TimeCalculatorV2_1 {
    constructor() {
        this.display = document.getElementById('currentTime');
        this.log = document.getElementById('calculationLog');
        this.audioCtx = null;
        this.reset();
        this.setupEventListeners();
    }

    reset() {
        this.inputString = '';
        this.totalMinutes = 0;
        this.currentOp = null;
        this.isTyping = true;
        this.updateDisplay('00:00');
    }

    // より「カチッ」とした機械的なクリック音
    playClickSound() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        const oscillator = this.audioCtx.createOscillator();
        const gainNode = this.audioCtx.createGain();

        // 短いインパルス音（スクエア波で鋭さを出す）
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(1500, this.audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(40, this.audioCtx.currentTime + 0.04);

        gainNode.gain.setValueAtTime(0.04, this.audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.04);

        oscillator.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);

        oscillator.start();
        oscillator.stop(this.audioCtx.currentTime + 0.04);
    }

    setupEventListeners() {
        document.querySelectorAll('.key').forEach(key => {
            key.addEventListener('click', () => {
                this.playClickSound();
                const value = key.dataset.value;
                if (value) this.handleInput(value);
            });
        });

        document.addEventListener('keydown', (e) => {
            // キーボードのEnterキーに対応
            if (e.key === 'Enter') {
                e.preventDefault();
                this.playClickSound();
                this.handleInput('equals');
                return;
            }
            if (e.key >= '0' && e.key <= '9') {
                this.playClickSound();
                this.handleInput(e.key);
            }
            if (e.key === '+') { this.playClickSound(); this.handleInput('add'); }
            if (e.key === '-') { this.playClickSound(); this.handleInput('subtract'); }
            if (e.key === '*') { this.playClickSound(); this.handleInput('multiply'); }
            if (e.key === '/') { this.playClickSound(); this.handleInput('divide'); }
            if (e.key === '=') { this.playClickSound(); this.handleInput('equals'); }
            if (e.key === 'Backspace') { this.playClickSound(); this.handleInput('backspace'); }
            if (e.key === 'Escape' || e.key.toLowerCase() === 'c') { this.playClickSound(); this.handleInput('clear'); }
        });
    }

    handleInput(value) {
        if (!isNaN(value)) {
            if (!this.isTyping) {
                this.inputString = value;
                this.isTyping = true;
            } else if (this.inputString.length < 4) {
                this.inputString += value;
            }
            this.updateDisplayFromInput();
        } else {
            switch (value) {
                case 'clear':
                    this.reset();
                    this.log.innerHTML = '';
                    break;
                case 'backspace':
                    if (this.isTyping && this.inputString.length > 0) {
                        this.inputString = this.inputString.slice(0, -1);
                        this.updateDisplayFromInput();
                    }
                    break;
                case 'add':
                case 'subtract':
                case 'multiply':
                case 'divide':
                    this.applyOperation(value);
                    break;
                case 'equals':
                    this.calculateTotal();
                    break;
            }
        }
    }

    updateDisplayFromInput() {
        let str = this.inputString || '0';
        let num = parseInt(str);
        let h = Math.floor(num / 100);
        let m = num % 100;
        this.display.textContent = h.toString().padStart(2, '0') + ':' + m.toString().padStart(2, '0');
    }

    getInputValue() {
        if (!this.inputString || this.inputString === '') return 0;
        let num = parseInt(this.inputString);

        if (this.currentOp === 'multiply' || this.currentOp === 'divide') {
            return num;
        }

        let h = Math.floor(num / 100);
        let m = num % 100;
        return h * 60 + m;
    }

    applyOperation(op) {
        if (this.inputString !== '' || this.totalMinutes !== 0) {
            const value = this.getInputValue();

            if (this.currentOp) {
                this.executePending(value);
            } else if (this.inputString !== '') {
                let num = parseInt(this.inputString);
                this.totalMinutes = Math.floor(num / 100) * 60 + (num % 100);
            }

            const opSymbols = { add: '+', subtract: '−', multiply: '×', divide: '÷' };
            const logValue = (this.currentOp === 'multiply' || this.currentOp === 'divide') ? value : this.formatMinutes(this.getInputValue());
            this.appendToLog(logValue + ' ' + opSymbols[op]);
        }

        this.currentOp = op;
        this.inputString = '';
        this.isTyping = true;
        this.updateDisplay('00:00');
    }

    executePending(val) {
        switch (this.currentOp) {
            case 'add': this.totalMinutes += val; break;
            case 'subtract': this.totalMinutes -= val; break;
            case 'multiply': this.totalMinutes *= val; break;
            case 'divide': if (val !== 0) this.totalMinutes /= val; break;
        }
    }

    calculateTotal() {
        if (this.inputString !== '' || this.currentOp) {
            const value = this.getInputValue();

            if (this.currentOp) {
                this.executePending(value);
                const logValue = (this.currentOp === 'multiply' || this.currentOp === 'divide') ? value : this.formatMinutes(this.getInputValue());
                this.appendToLog(logValue + ' =');
            } else if (this.inputString !== '') {
                let num = parseInt(this.inputString);
                this.totalMinutes = Math.floor(num / 100) * 60 + (num % 100);
                this.appendToLog(this.formatMinutes(this.totalMinutes) + ' =');
            }
        }

        // 24時間ラップを解除し、純粋な計算機として動作させる
        let finalMinutes = Math.round(this.totalMinutes);

        const resultStr = this.formatMinutes(finalMinutes);
        this.updateDisplay(resultStr);

        this.totalMinutes = finalMinutes;
        this.inputString = '';
        this.currentOp = null;
        this.isTyping = false;
    }

    updateDisplay(str) {
        this.display.textContent = str || '00:00';
    }

    formatMinutes(totalMins) {
        const absMins = Math.abs(Math.round(totalMins));
        const h = Math.floor(absMins / 60);
        const m = absMins % 60;
        const sign = totalMins < 0 ? '-' : '';
        return sign + h.toString().padStart(2, '0') + ':' + m.toString().padStart(2, '0');
    }

    appendToLog(text) {
        const div = document.createElement('div');
        div.textContent = text;
        this.log.appendChild(div);
        this.log.scrollTop = this.log.scrollHeight;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new TimeCalculatorV2_1();
});
