class EventManager {
    constructor() {
        this.events = {}; // 存储所有组件的事件
        this.currentScene = 'edit'; // 当前场景：'edit' 或 'event'
        this.easymakeEditor = null; // EasyMake编辑器实例的引用
        this.currentComponentId = null; // 当前正在编辑事件的组件ID
        this.eventHistory = {}; // 每个组件的编辑历史
        this.historyStep = {}; // 每个组件的历史步骤
    }
    
    init(editor) {
        this.easymakeEditor = editor;
        this.setupEventScene();
    }
    
    // 设置事件场景的UI
    setupEventScene() {
        // 添加场景切换按钮
        const toolbar = document.querySelector('.toolbar-section:first-child');
        const sceneSwitch = document.createElement('div');
        sceneSwitch.className = 'scene-switch';
        sceneSwitch.innerHTML = `
            <button class="btn btn-scene active" data-scene="edit">页面编辑</button>
            <button class="btn btn-scene" data-scene="event">事件处理</button>
        `;
        toolbar.appendChild(sceneSwitch);
        
        // 添加事件编辑区域
        const eventEditor = document.createElement('div');
        eventEditor.id = 'eventEditor';
        eventEditor.className = 'event-editor';
        eventEditor.style.display = 'none';
        document.querySelector('.main-content').appendChild(eventEditor);
        
        // 添加场景切换事件
        document.querySelectorAll('.btn-scene').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchScene(e.target.dataset.scene);
            });
        });
    }
    
    // 切换场景
    switchScene(scene) {
        this.currentScene = scene;
        
        // 更新按钮状态
        document.querySelectorAll('.btn-scene').forEach(btn => {
            if (btn.dataset.scene === scene) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        // 显示/隐藏相应的编辑区域
        const designArea = document.querySelector('.design-area');
        const eventEditor = document.getElementById('eventEditor');
        
        if (scene === 'edit') {
            designArea.style.display = 'flex';
            eventEditor.style.display = 'none';
        } else {
            designArea.style.display = 'none';
            eventEditor.style.display = 'flex';
            this.renderEventEditor();
        }
    }
    
    // 渲染事件编辑器
    renderEventEditor() {
        const eventEditor = document.getElementById('eventEditor');
        const components = this.easymakeEditor.components;
        
        let html = `
            <div class="event-sidebar">
                <h3>组件列表</h3>
                <div class="component-list">
        `;
        
        // 添加组件列表
        components.forEach(component => {
            const componentName = this.getComponentName(component.type);
            html += `
                <div class="event-component-item" data-component-id="${component.id}">
                    <i class="fas ${this.getComponentIcon(component.type)}"></i>
                    <span>${componentName}-${this.getComponentNumber(component.id)}</span>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
            <div class="event-content">
                <div class="event-header">
                    <h3>事件编辑器</h3>
                    <div class="event-actions">
                        <button class="btn btn-primary" id="saveEvents">保存事件</button>
                        <button class="btn btn-secondary" id="generateEventCode">生成代码</button>
                    </div>
                </div>
                <div class="event-workspace">
                    <div class="event-code-container">
                        <div class="event-code-header">
                            <h4 id="selectedComponentTitle">选择一个组件以编辑事件</h4>
                        </div>
                        <div class="event-code-editor" id="eventCodeEditor" style="display: none;">
                            <div class="event-info">
                                <p>编辑组件事件时，可以使用以下语法：</p>
                                <ul>
                                    <li><code>event.type</code> - 事件类型（如：'click', 'change'等）</li>
                                    <li><code>component.{componentId}</code> - 访问组件属性和方法</li>
                                </ul>
                            </div>
                            <textarea id="eventCode" placeholder="在此输入事件处理代码..."></textarea>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        eventEditor.innerHTML = html;
        
        // 添加事件监听器
        this.setupEventEditorListeners();
        
        // 加载已保存的事件
        this.loadEvents();
    }
    
    // 获取组件名称
    getComponentName(type) {
        const nameMap = {
            'text': '文本',
            'heading': '标题',
            'paragraph': '段落',
            'input': '输入框',
            'textarea': '文本域',
            'checkbox': '复选框',
            'radio': '单选按钮',
            'select': '下拉选择',
            'button': '按钮',
            'link': '链接',
            'image': '图片',
            'video': '视频',
            'audio': '音频',
            'container': '容器',
            'grid': '网格',
            'flex': '弹性布局',
            'list': '列表',
            'table': '表格',
            'form': '表单',
            'navigation': '导航',
            'tabs': '选项卡',
            'accordion': '手风琴',
            'modal': '模态框',
            'alert': '提示框',
            'badge': '标签',
            'card': '卡片',
            'progress': '进度条',
            'spinner': '加载动画'
        };
        
        return nameMap[type] || type;
    }
    
    // 获取组件图标
    getComponentIcon(type) {
        const iconMap = {
            'text': 'fa-font',
            'heading': 'fa-heading',
            'paragraph': 'fa-paragraph',
            'input': 'fa-keyboard',
            'textarea': 'fa-align-left',
            'checkbox': 'fa-check-square',
            'radio': 'fa-dot-circle',
            'select': 'fa-caret-down',
            'button': 'fa-square',
            'link': 'fa-link',
            'image': 'fa-image',
            'video': 'fa-video',
            'audio': 'fa-music',
            'container': 'fa-th-large',
            'grid': 'fa-th',
            'flex': 'fa-columns',
            'list': 'fa-list',
            'table': 'fa-table',
            'form': 'fa-wpforms',
            'navigation': 'fa-bars',
            'tabs': 'fa-folder',
            'accordion': 'fa-plus-square',
            'modal': 'fa-window-maximize',
            'alert': 'fa-exclamation-triangle',
            'badge': 'fa-tag',
            'card': 'fa-id-card',
            'progress': 'fa-tasks',
            'spinner': 'fa-spinner'
        };
        
        return iconMap[type] || 'fa-square';
    }
    
    // 获取组件编号
    getComponentNumber(id) {
        const parts = id.split('-');
        return parts[1] || '0';
    }
    
    // 设置事件编辑器的事件监听器
    setupEventEditorListeners() {
        // 组件列表点击事件
        document.querySelectorAll('.event-component-item').forEach(item => {
            item.addEventListener('click', () => {
                this.selectComponentForEvent(item.dataset.componentId);
            });
        });
        
        // 保存事件按钮
        document.getElementById('saveEvents').addEventListener('click', () => {
            this.saveCurrentEvent();
            this.saveEvents();
        });
        
        // 生成代码按钮
        document.getElementById('generateEventCode').addEventListener('click', () => {
            this.generateEventCode();
        });
        
        // 为事件代码编辑器添加快捷键支持
        this.setupEventCodeShortcuts();
    }
    
    // 设置事件代码编辑器的快捷键
    setupEventCodeShortcuts() {
        const eventCode = document.getElementById('eventCode');
        
        // 保存当前状态到历史记录
        const saveToHistory = () => {
            if (!this.currentComponentId) return;
            
            const componentHistory = this.eventHistory[this.currentComponentId];
            const currentStep = this.historyStep[this.currentComponentId];
            const currentValue = eventCode.value;
            
            // 检查是否与上一步相同，避免重复记录
            if (componentHistory.length === 0 || 
                componentHistory[Math.max(0, currentStep)] !== currentValue) {
                
                // 删除当前步骤之后的所有历史记录
                componentHistory.splice(currentStep + 1);
                
                // 添加新的历史记录
                componentHistory.push(currentValue);
                this.historyStep[this.currentComponentId] = componentHistory.length - 1;
                
                // 限制历史记录数量
                if (componentHistory.length > 50) {
                    componentHistory.shift();
                    this.historyStep[this.currentComponentId]--;
                }
            }
        };
        
        // 监听输入事件，定期保存历史记录
        let typingTimer;
        eventCode.addEventListener('input', () => {
            clearTimeout(typingTimer);
            typingTimer = setTimeout(saveToHistory, 500); // 停止输入500ms后保存
        });
        
        // 确保用户可以在事件代码编辑器中使用标准快捷键
        eventCode.addEventListener('keydown', (e) => {
            // 粘贴
            if (e.ctrlKey && e.key === 'v') {
                e.stopPropagation(); // 阻止事件冒泡，防止被全局快捷键拦截
                return; // 允许默认粘贴行为
            }
            
            // 剪切
            if (e.ctrlKey && e.key === 'x') {
                e.stopPropagation(); // 阻止事件冒泡
                
                // 在剪切前保存历史
                setTimeout(saveToHistory, 10);
                
                return; // 允许默认剪切行为
            }
            
            // 复制
            if (e.ctrlKey && e.key === 'c') {
                e.stopPropagation(); // 阻止事件冒泡
                return; // 允许默认复制行为
            }
            
            // 全选
            if (e.ctrlKey && e.key === 'a') {
                e.stopPropagation(); // 阻止事件冒泡
                return; // 允许默认全选行为
            }
            
            // 撤销
            if (e.ctrlKey && e.key === 'z') {
                e.preventDefault(); // 阻止默认行为
                this.undoEventCode();
                return;
            }
            
            // 重做
            if (e.ctrlKey && e.key === 'y') {
                e.preventDefault(); // 阻止默认行为
                this.redoEventCode();
                return;
            }
        });
    }
    
    // 撤销事件代码
    undoEventCode() {
        if (!this.currentComponentId) return;
        
        const componentHistory = this.eventHistory[this.currentComponentId];
        const currentStep = this.historyStep[this.currentComponentId];
        
        if (currentStep > 0) {
            this.historyStep[this.currentComponentId]--;
            document.getElementById('eventCode').value = componentHistory[currentStep - 1];
        }
    }
    
    // 重做事件代码
    redoEventCode() {
        if (!this.currentComponentId) return;
        
        const componentHistory = this.eventHistory[this.currentComponentId];
        const currentStep = this.historyStep[this.currentComponentId];
        
        if (currentStep < componentHistory.length - 1) {
            this.historyStep[this.currentComponentId]++;
            document.getElementById('eventCode').value = componentHistory[currentStep + 1];
        }
    }
    
    // 选择组件以编辑事件
    selectComponentForEvent(componentId) {
        // 更新UI
        document.querySelectorAll('.event-component-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        document.querySelector(`[data-component-id="${componentId}"]`).classList.add('selected');
        
        // 显示事件编辑器
        const component = this.easymakeEditor.components.find(c => c.id === componentId);
        const componentName = this.getComponentName(component.type);
        const componentNumber = this.getComponentNumber(componentId);
        
        // 设置当前组件ID
        this.currentComponentId = componentId;
        
        document.getElementById('selectedComponentTitle').textContent = `${componentName}-${componentNumber} 事件`;
        document.getElementById('eventCodeEditor').style.display = 'block';
        
        // 添加复制按钮（如果还没有）
        let copyButton = document.getElementById('copyEventCodeEditor');
        if (!copyButton) {
            copyButton = document.createElement('button');
            copyButton.id = 'copyEventCodeEditor';
            copyButton.className = 'btn btn-secondary';
            copyButton.textContent = '复制代码';
            copyButton.style.marginTop = '10px';
            copyButton.addEventListener('click', () => {
                const eventCode = document.getElementById('eventCode');
                eventCode.select();
                document.execCommand('copy');
                this.showNotification('事件代码已复制到剪贴板');
            });
            
            document.getElementById('eventCodeEditor').appendChild(copyButton);
        }
        
        // 初始化历史记录（如果还没有）
        if (!this.eventHistory[componentId]) {
            this.eventHistory[componentId] = [];
            this.historyStep[componentId] = -1;
        }
        
        // 加载已保存的事件代码
        const savedEvent = this.events[componentId] || '';
        document.getElementById('eventCode').value = savedEvent;
    }
    
    // 保存当前事件
    saveCurrentEvent() {
        const componentId = document.querySelector('.event-component-item.selected')?.dataset.componentId;
        if (!componentId) return;
        
        const eventCode = document.getElementById('eventCode').value;
        this.events[componentId] = eventCode;
    }
    
    // 保存所有事件到本地存储
    saveEvents() {
        localStorage.setItem('easymake_events', JSON.stringify(this.events));
        
        // 显示保存成功提示
        this.showNotification('事件已保存');
    }
    
    // 从本地存储加载事件
    loadEvents() {
        const savedEvents = localStorage.getItem('easymake_events');
        if (savedEvents) {
            this.events = JSON.parse(savedEvents);
        }
    }
    
    // 生成事件代码
    generateEventCode() {
        this.saveCurrentEvent();
        
        let code = '// 自动生成的事件处理代码\n';
        code += 'const easymakeEvents = {\n';
        
        for (const [componentId, eventCode] of Object.entries(this.events)) {
            if (!eventCode) continue;
            
            const component = this.easymakeEditor.components.find(c => c.id === componentId);
            const componentName = this.getComponentName(component.type);
            const componentNumber = this.getComponentNumber(componentId);
            
            code += `  // ${componentName}-${componentNumber}\n`;
            
            // 处理事件代码
            let processedCode = this.processEventCode(eventCode, componentId);
            
            code += `  ${componentId}: function(event) {\n${processedCode}\n  },\n`;
        }
        
        code += '};\n\n';
        code += '// 为所有组件添加事件监听器\n';
        code += 'function initEasymakeEvents() {\n';
        
        for (const componentId of Object.keys(this.events)) {
            code += `  const element_${componentId} = document.getElementById('${componentId}');\n`;
            code += `  if (element_${componentId}) {\n`;
            code += `    element_${componentId}.addEventListener('click', function(e) { easymakeEvents.${componentId}(e); });\n`;
            
            // 为表单元素添加change事件
            const component = this.easymakeEditor.components.find(c => c.id === componentId);
            if (['input', 'textarea', 'select', 'checkbox', 'radio'].includes(component.type)) {
                code += `    element_${componentId}.addEventListener('change', function(e) { easymakeEvents.${componentId}(e); });\n`;
            }
            
            code += `  }\n`;
        }
        
        code += '}\n\n';
        code += '// 页面加载完成后初始化事件\n';
        code += 'document.addEventListener("DOMContentLoaded", function() {\n';
        code += '  initEasymakeEvents();\n';
        code += '});';
        
        // 显示代码模态框
        this.showCodeModal(code);
    }
    

    
    // 显示代码模态框
    showCodeModal(code) {
        // 创建模态框
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        
        modal.innerHTML = `
            <div class="modal-content" style="width: 80%; height: 80%;">
                <div class="modal-header">
                    <span class="close">&times;</span>
                    <h2>事件处理代码</h2>
                </div>
                <div class="modal-body" style="height: calc(100% - 60px);">
                    <div style="margin-bottom: 10px;">
                        <button class="btn btn-primary" id="copyEventCode">复制代码</button>
                    </div>
                    <textarea id="generatedEventCode" style="width: 100%; height: calc(100% - 40px); font-family: monospace; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">${code}</textarea>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // 关闭模态框
        modal.querySelector('.close').addEventListener('click', () => {
            document.body.removeChild(modal);
        });
        
        // 复制代码
        document.getElementById('copyEventCode').addEventListener('click', () => {
            const textarea = document.getElementById('generatedEventCode');
            textarea.select();
            document.execCommand('copy');
            this.showNotification('代码已复制到剪贴板');
        });
    }
    

    
    // 显示通知
    showNotification(message) {
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.backgroundColor = '#4CAF50';
        notification.style.color = 'white';
        notification.style.padding = '10px 20px';
        notification.style.borderRadius = '4px';
        notification.style.zIndex = '1000';
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 3000);
    }
}