// EasyMake 可视化前端编辑器

class EasyMakeEditor {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.propertiesPanel = document.getElementById('propertiesContent');
        this.contextMenu = document.getElementById('contextMenu');
        this.htmlModal = document.getElementById('htmlModal');
        this.alignLines = document.getElementById('alignLines');
        this.hLine = document.getElementById('hLine');
        this.vLine = document.getElementById('vLine');
        
        this.components = [];
        this.selectedComponent = null;
        this.componentIdCounter = 0;
        this.history = [];
        this.historyStep = -1;
        this.isDragging = false;
        this.isResizing = false;
        this.draggedComponent = null;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.componentStartX = 0;
        this.componentStartY = 0;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadProjectFromLocalStorage();
        
        // 等待事件管理器初始化
        document.addEventListener('DOMContentLoaded', () => {
            // 确保事件管理器已经初始化
            if (!window.eventManager) {
                setTimeout(() => {
                    if (!window.eventManager) {
                        console.warn('事件管理器未初始化，事件功能可能无法正常工作');
                    }
                }, 1000);
            }
        });
    }
    
    setupEventListeners() {
        // 工具栏按钮事件
        document.getElementById('newProject').addEventListener('click', () => this.newProject());
        document.getElementById('saveProject').addEventListener('click', () => this.saveProject());
        document.getElementById('loadProject').addEventListener('click', () => this.loadProject());
        document.getElementById('exportJson').addEventListener('click', () => this.exportJson());
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importJson').click();
        });
        document.getElementById('importJson').addEventListener('change', (e) => this.importJson(e));
        document.getElementById('undo').addEventListener('click', () => this.undo());
        document.getElementById('redo').addEventListener('click', () => this.redo());
        document.getElementById('generateHtml').addEventListener('click', () => this.generateHtml());
        document.getElementById('preview').addEventListener('click', () => this.preview());
        document.getElementById('clearCanvas').addEventListener('click', () => this.clearCanvas());
        document.getElementById('copyHtml').addEventListener('click', () => this.copyHtml());
        
        // 模态框关闭事件
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                e.target.closest('.modal').style.display = 'none';
            });
        });
        
        // 点击模态框外部关闭
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
        
        // 右键菜单事件
        document.getElementById('editComponent').addEventListener('click', () => this.editComponent());
        document.getElementById('duplicateComponent').addEventListener('click', () => this.duplicateComponent());
        document.getElementById('deleteComponent').addEventListener('click', () => this.deleteComponent());
        document.getElementById('bringToFront').addEventListener('click', () => this.bringToFront());
        document.getElementById('sendToBack').addEventListener('click', () => this.sendToBack());
        
        // 画布事件
        this.canvas.addEventListener('click', (e) => {
            if (e.target === this.canvas) {
                this.deselectAll();
            }
        });
        
        // 组件面板拖拽事件
        this.setupComponentPanelDrag();
        
        // 画布拖放事件
        this.setupCanvasDrop();
        
        // 全局点击事件（隐藏右键菜单）
        document.addEventListener('click', () => {
            this.contextMenu.style.display = 'none';
        });
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            // 检查当前是否在事件编辑场景中，或者焦点在文本输入框中
            const isInEventScene = window.eventManager && window.eventManager.currentScene === 'event';
            const isTextInput = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';
            
            // 如果在事件编辑场景或在文本输入框中，不处理快捷键
            if (isInEventScene || isTextInput) {
                return;
            }
            
            // Delete键删除选中组件
            if (e.key === 'Delete' && this.selectedComponent) {
                this.deleteComponent();
            }
            // Ctrl+Z 撤销
            if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                this.undo();
            }
            // Ctrl+Y 重做
            if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                this.redo();
            }
            // Ctrl+C 复制
            if (e.ctrlKey && e.key === 'c' && this.selectedComponent) {
                e.preventDefault();
                this.copyComponent();
            }
            // Ctrl+V 粘贴
            if (e.ctrlKey && e.key === 'v') {
                e.preventDefault();
                this.pasteComponent();
            }
            // Ctrl+S 保存
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                this.saveProject();
            }
        });
        
        // 属性面板调整大小功能
        this.setupPropertiesPanelResize();
        

    }
    
    setupComponentPanelDrag() {
        const componentItems = document.querySelectorAll('.component-item');
        
        componentItems.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.effectAllowed = 'copy';
                e.dataTransfer.setData('componentType', item.dataset.componentType);
                item.classList.add('dragging');
            });
            
            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
            });
        });
    }
    
    setupCanvasDrop() {
        this.canvas.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        });
        
        this.canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            
            const componentType = e.dataTransfer.getData('componentType');
            if (!componentType) return;
            
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            this.addComponent(componentType, x, y);
        });
    }
    
    addComponent(type, x, y) {
        // 生成组件ID，格式为"类型-数字"
        const id = `${type}-${this.getComponentNumber(type)}`;
        
        const component = {
            id,
            type,
            x: Math.round(x),
            y: Math.round(y),
            width: 150,
            height: 50,
            content: this.getDefaultContent(type),
            styles: this.getDefaultStyles(type)
        };
        
        this.components.push(component);
        this.renderComponent(component);
        this.selectComponent(component);
        this.saveToHistory();
        
        return component;
    }
    
    // 获取组件的序号
    getComponentNumber(type) {
        const typeComponents = this.components.filter(c => c.type === type);
        return typeComponents.length;
    }
    
    getDefaultContent(type) {
        const contentMap = {
            'text': '文本内容',
            'heading': '标题文本',
            'paragraph': '这是一段段落文本，可以包含多个句子。段落是网页中最常见的文本元素之一。',
            'input': '',
            'textarea': '这是多行文本输入框的内容',
            'button': '按钮',
            'link': {
                text: '这是一个链接',
                url: '#',
                target: '_blank'
            },
            'image': 'https://picsum.photos/seed/easymake/300/200.jpg',
            'video': {
                src: '',
                poster: 'https://picsum.photos/seed/easymake/300/200.jpg',
                controls: true,
                width: '100%',
                height: '200'
            },
            'audio': {
                src: '',
                controls: true
            },
            'container': '',
            'grid': {
                items: [
                    { content: '网格项1' },
                    { content: '网格项2' },
                    { content: '网格项3' }
                ],
                columns: 3
            },
            'flex': {
                items: [
                    { content: '弹性项1', flex: '1' },
                    { content: '弹性项2', flex: '1' },
                    { content: '弹性项3', flex: '1' }
                ],
                direction: 'row',
                justify: 'space-between'
            },
            'list': {
                type: 'ul', // ul 或 ol
                items: [
                    '列表项 1',
                    '列表项 2',
                    '列表项 3'
                ]
            },
            'table': {
                headers: ['表头1', '表头2'],
                rows: [
                    ['数据1', '数据2'],
                    ['数据3', '数据4']
                ]
            },
            'form': {
                fields: [
                    {
                        type: 'text',
                        label: '表单标签',
                        name: 'field1',
                        placeholder: '请输入内容'
                    }
                ]
            },
            'navigation': {
                items: [
                    { text: '导航项 1', url: '#' },
                    { text: '导航项 2', url: '#' },
                    { text: '导航项 3', url: '#' }
                ],
                orientation: 'horizontal'
            },
            'tabs': {
                tabs: [
                    { title: '选项卡1', content: '选项卡1的内容', active: true },
                    { title: '选项卡2', content: '选项卡2的内容', active: false },
                    { title: '选项卡3', content: '选项卡3的内容', active: false }
                ]
            },
            'accordion': {
                items: [
                    { title: '手风琴标题1', content: '手风琴内容1', expanded: false },
                    { title: '手风琴标题2', content: '手风琴内容2', expanded: false }
                ]
            },
            'modal': {
                trigger: '打开模态框',
                title: '模态框标题',
                content: '模态框内容',
                footer: '<button class="modal-close">关闭</button>'
            },
            'alert': {
                type: 'info', // info, success, warning, danger
                content: '这是一个提示信息！'
            },
            'badge': {
                text: '标签',
                type: 'primary' // primary, secondary, success, danger, warning, info
            },
            'card': {
                header: '卡片标题',
                body: '卡片内容',
                footer: '卡片底部'
            },
            'progress': {
                value: 70,
                max: 100,
                showText: true
            },
            'spinner': {
                type: 'border' // border 或 grow
            },
            'checkbox': {
                id: 'checkbox1',
                label: '复选框选项',
                checked: false
            },
            'radio': {
                name: 'radioGroup',
                options: [
                    { id: 'radio1', label: '选项1', checked: true },
                    { id: 'radio2', label: '选项2', checked: false }
                ]
            },
            'select': {
                options: [
                    { value: 'option1', text: '选项1', selected: false },
                    { value: 'option2', text: '选项2', selected: false },
                    { value: 'option3', text: '选项3', selected: false }
                ]
            }
        };
        
        return contentMap[type] || '';
    }
    
    getDefaultStyles(type) {
        const baseStyles = {
            fontSize: '14px',
            fontFamily: 'Arial, sans-serif',
            color: '#333333',
            backgroundColor: '#ffffff',
            borderWidth: '0px',
            borderStyle: 'solid',
            borderColor: '#cccccc',
            borderRadius: '0px',
            padding: '5px',
            margin: '0px',
            textAlign: 'left',
            zIndex: '1'
        };
        
        // 针对不同组件的特殊默认样式
        if (type === 'heading') {
            return {
                ...baseStyles,
                fontSize: '24px',
                fontWeight: 'bold',
                marginBottom: '10px'
            };
        }
        
        if (type === 'paragraph') {
            return {
                ...baseStyles,
                lineHeight: '1.6',
                marginBottom: '15px'
            };
        }
        
        if (type === 'input') {
            return {
                ...baseStyles,
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#cccccc',
                borderRadius: '4px',
                padding: '8px 12px',
                outline: 'none'
            };
        }
        
        if (type === 'textarea') {
            return {
                ...baseStyles,
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#cccccc',
                borderRadius: '4px',
                padding: '8px 12px',
                outline: 'none',
                resize: 'vertical',
                minHeight: '100px'
            };
        }
        
        if (type === 'checkbox' || type === 'radio') {
            return {
                ...baseStyles,
                padding: '10px 0'
            };
        }
        
        if (type === 'select') {
            return {
                ...baseStyles,
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#cccccc',
                borderRadius: '4px',
                padding: '8px 12px',
                outline: 'none'
            };
        }
        
        if (type === 'button') {
            return {
                ...baseStyles,
                backgroundColor: '#4CAF50',
                color: '#ffffff',
                borderRadius: '4px',
                padding: '8px 15px',
                textAlign: 'center',
                cursor: 'pointer',
                border: 'none'
            };
        }
        
        if (type === 'link') {
            return {
                ...baseStyles,
                color: '#2196F3',
                textDecoration: 'underline',
                cursor: 'pointer'
            };
        }
        
        if (type === 'image') {
            return {
                ...baseStyles,
                maxWidth: '100%',
                height: 'auto',
                objectFit: 'contain',
                padding: '0'
            };
        }
        
        if (type === 'video' || type === 'audio') {
            return {
                ...baseStyles,
                width: '100%',
                maxWidth: '500px'
            };
        }
        
        if (type === 'container') {
            return {
                ...baseStyles,
                borderWidth: '1px',
                borderStyle: 'dashed',
                borderColor: '#cccccc',
                minHeight: '100px',
                display: 'flex',
                flexDirection: 'column'
            };
        }
        
        if (type === 'grid') {
            return {
                ...baseStyles,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: '10px',
                padding: '10px',
                borderWidth: '1px',
                borderStyle: 'dashed',
                borderColor: '#cccccc'
            };
        }
        
        if (type === 'flex') {
            return {
                ...baseStyles,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px',
                borderWidth: '1px',
                borderStyle: 'dashed',
                borderColor: '#cccccc'
            };
        }
        
        if (type === 'list') {
            return {
                ...baseStyles,
                listStylePosition: 'inside',
                paddingLeft: '20px'
            };
        }
        
        if (type === 'table') {
            return {
                ...baseStyles,
                borderCollapse: 'collapse',
                width: '100%',
                textAlign: 'left'
            };
        }
        
        if (type === 'form') {
            return {
                ...baseStyles,
                padding: '15px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#dddddd',
                borderRadius: '4px'
            };
        }
        
        if (type === 'navigation') {
            return {
                ...baseStyles,
                backgroundColor: '#333333',
                color: '#ffffff',
                borderWidth: '0px',
                padding: '0px',
                display: 'flex',
                listStyle: 'none'
            };
        }
        
        if (type === 'tabs') {
            return {
                ...baseStyles,
                width: '100%',
                maxWidth: '500px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#dddddd',
                borderRadius: '4px'
            };
        }
        
        if (type === 'accordion') {
            return {
                ...baseStyles,
                width: '100%',
                maxWidth: '500px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#dddddd',
                borderRadius: '4px'
            };
        }
        
        if (type === 'modal') {
            return {
                ...baseStyles,
                padding: '0'
            };
        }
        
        if (type === 'alert') {
            return {
                ...baseStyles,
                backgroundColor: '#f8d7da',
                color: '#721c24',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#f5c6cb',
                borderRadius: '4px',
                padding: '15px',
                marginBottom: '15px'
            };
        }
        
        if (type === 'badge') {
            return {
                ...baseStyles,
                backgroundColor: '#007bff',
                color: '#ffffff',
                borderRadius: '10px',
                padding: '3px 7px',
                fontSize: '12px',
                fontWeight: 'bold',
                display: 'inline-block'
            };
        }
        
        if (type === 'card') {
            return {
                ...baseStyles,
                width: '100%',
                maxWidth: '300px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#dddddd',
                borderRadius: '4px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                overflow: 'hidden'
            };
        }
        
        if (type === 'progress') {
            return {
                ...baseStyles,
                backgroundColor: '#e9ecef',
                borderRadius: '4px',
                overflow: 'hidden',
                height: '20px',
                padding: '0'
            };
        }
        
        if (type === 'spinner') {
            return {
                ...baseStyles,
                width: '40px',
                height: '40px',
                border: '4px solid rgba(0,0,0,0.1)',
                borderRadius: '50%',
                borderTopColor: '#007bff',
                padding: '0'
            };
        }
        
        return baseStyles;
    }
    
    renderComponent(component) {
        const element = document.createElement('div');
        element.id = component.id;
        element.className = `canvas-component component-${component.type}`;
        element.style.left = `${component.x}px`;
        element.style.top = `${component.y}px`;
        element.style.width = `${component.width}px`;
        element.style.minHeight = `${component.height}px`;
        
        // 应用样式
        Object.keys(component.styles).forEach(style => {
            element.style[style] = component.styles[style];
        });
        
        // 添加内容
        this.setComponentContent(element, component);
        
        // 添加调整大小手柄
        this.addResizeHandles(element);
        
        // 添加事件监听器
        this.addComponentEventListeners(element, component);
        
        this.canvas.appendChild(element);
    }
    
    setComponentContent(element, component) {
        switch (component.type) {
            case 'text':
                element.textContent = component.content;
                element.contentEditable = false;
                break;
            case 'heading':
                element.innerHTML = `<h2>${component.content}</h2>`;
                break;
            case 'paragraph':
                element.innerHTML = `<p>${component.content}</p>`;
                break;
            case 'input':
                element.innerHTML = `<input type="text" value="${component.content}" placeholder="输入框" style="width: 100%; border: none; background: transparent; outline: none;">`;
                break;
            case 'textarea':
                element.innerHTML = `<textarea placeholder="多行文本框" style="width: 100%; height: 100%; border: none; background: transparent; outline: none; resize: none;">${component.content}</textarea>`;
                break;
            case 'checkbox':
                element.innerHTML = `<input type="checkbox" id="${component.content.id}" ${component.content.checked ? 'checked' : ''}> <label for="${component.content.id}">${component.content.label}</label>`;
                break;
            case 'radio':
                let radioHtml = '';
                component.content.options.forEach(option => {
                    radioHtml += `<input type="radio" id="${option.id}" name="${component.content.name}" ${option.checked ? 'checked' : ''}> <label for="${option.id}">${option.label}</label><br>`;
                });
                element.innerHTML = radioHtml;
                break;
            case 'select':
                let selectHtml = '<select style="width: 100%; border: none; background: transparent; outline: none;">';
                component.content.options.forEach(option => {
                    selectHtml += `<option value="${option.value}" ${option.selected ? 'selected' : ''}>${option.text}</option>`;
                });
                selectHtml += '</select>';
                element.innerHTML = selectHtml;
                break;
            case 'button':
                element.textContent = component.content;
                break;
            case 'link':
                element.innerHTML = `<a href="${component.content.url}" target="${component.content.target}">${component.content.text}</a>`;
                break;
            case 'image':
                element.innerHTML = `<img src="${component.content}" alt="图片" style="width: 100%; height: 100%; object-fit: contain;">`;
                break;
            case 'video':
                element.innerHTML = `<video controls="${component.content.controls}" width="${component.content.width}" height="${component.content.height}" poster="${component.content.poster}"><source src="${component.content.src}" type="video/mp4">您的浏览器不支持视频标签</video>`;
                break;
            case 'audio':
                element.innerHTML = `<audio controls="${component.content.controls}"><source src="${component.content.src}" type="audio/mpeg">您的浏览器不支持音频标签</audio>`;
                break;
            case 'container':
                element.innerHTML = component.content;
                element.style.display = 'flex';
                element.style.flexDirection = 'column';
                break;
            case 'grid':
                let gridHtml = '';
                component.content.items.forEach(item => {
                    gridHtml += `<div class="grid-item">${item.content}</div>`;
                });
                element.innerHTML = gridHtml;
                break;
            case 'flex':
                let flexHtml = '';
                component.content.items.forEach(item => {
                    flexHtml += `<div class="flex-item" style="flex: ${item.flex}">${item.content}</div>`;
                });
                element.innerHTML = flexHtml;
                break;
            case 'list':
                const listType = component.content.type === 'ol' ? 'ol' : 'ul';
                let listHtml = `<${listType}>`;
                component.content.items.forEach(item => {
                    listHtml += `<li>${item}</li>`;
                });
                listHtml += `</${listType}>`;
                element.innerHTML = listHtml;
                element.style.padding = '0';
                element.style.margin = '0';
                break;
            case 'table':
                let tableHtml = '<table style="width: 100%; border-collapse: collapse;">';
                
                // 表头
                if (component.content.headers && component.content.headers.length > 0) {
                    tableHtml += '<tr>';
                    component.content.headers.forEach(header => {
                        tableHtml += `<th style="border: 1px solid #ddd; padding: 8px; text-align: left;">${header}</th>`;
                    });
                    tableHtml += '</tr>';
                }
                
                // 数据行
                if (component.content.rows && component.content.rows.length > 0) {
                    component.content.rows.forEach(row => {
                        tableHtml += '<tr>';
                        row.forEach(cell => {
                            tableHtml += `<td style="border: 1px solid #ddd; padding: 8px; text-align: left;">${cell}</td>`;
                        });
                        tableHtml += '</tr>';
                    });
                }
                
                tableHtml += '</table>';
                element.innerHTML = tableHtml;
                break;
            case 'form':
                let formHtml = '';
                component.content.fields.forEach(field => {
                    formHtml += `<div class="form-group" style="margin-bottom: 15px;">`;
                    formHtml += `<label style="display: block; margin-bottom: 5px; font-weight: bold;">${field.label}</label>`;
                    formHtml += `<input type="${field.type}" name="${field.name}" placeholder="${field.placeholder}" class="form-control" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">`;
                    formHtml += `</div>`;
                });
                element.innerHTML = formHtml;
                break;
            case 'navigation':
                let navHtml = `<ul style="list-style: none; padding: 0; margin: 0; display: ${component.content.orientation === 'horizontal' ? 'flex' : 'block'};">`;
                component.content.items.forEach(item => {
                    navHtml += `<li style="${component.content.orientation === 'horizontal' ? 'margin-right: 15px;' : 'margin-bottom: 10px;'}"><a href="${item.url}" target="_blank">${item.text}</a></li>`;
                });
                navHtml += '</ul>';
                element.innerHTML = navHtml;
                break;
            case 'tabs':
                let tabsHtml = '<div class="tab-container">';
                
                // 选项卡头部
                tabsHtml += '<div class="tab-header" style="display: flex; border-bottom: 1px solid #ddd;">';
                component.content.tabs.forEach((tab, index) => {
                    tabsHtml += `<div class="tab-item ${tab.active ? 'active' : ''}" style="padding: 10px 15px; cursor: pointer; ${tab.active ? 'border-bottom: 2px solid #4CAF50; font-weight: bold;' : ''}">${tab.title}</div>`;
                });
                tabsHtml += '</div>';
                
                // 选项卡内容
                tabsHtml += '<div class="tab-content" style="padding: 15px;">';
                const activeTab = component.content.tabs.find(tab => tab.active);
                if (activeTab) {
                    tabsHtml += activeTab.content;
                }
                tabsHtml += '</div>';
                
                tabsHtml += '</div>';
                element.innerHTML = tabsHtml;
                break;
            case 'accordion':
                let accordionHtml = '<div class="accordion-container">';
                
                component.content.items.forEach((item, index) => {
                    accordionHtml += '<div class="accordion-item" style="margin-bottom: 5px;">';
                    accordionHtml += `<div class="accordion-header" style="background-color: #f5f5f5; padding: 10px; cursor: pointer; border: 1px solid #ddd;">${item.title}</div>`;
                    accordionHtml += `<div class="accordion-content" style="padding: 10px; border: 1px solid #ddd; border-top: none; ${item.expanded ? '' : 'display: none;'}">${item.content}</div>`;
                    accordionHtml += '</div>';
                });
                
                accordionHtml += '</div>';
                element.innerHTML = accordionHtml;
                break;
            case 'modal':
                const modalId = `modal-${component.id}`;
                let modalHtml = `<button class="modal-trigger" style="padding: 8px 15px; background-color: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;" onclick="document.getElementById('${modalId}').style.display='flex'">${component.content.trigger}</button>`;
                modalHtml += `<div id="${modalId}" class="modal-dialog" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.5); display: none; justify-content: center; align-items: center; z-index: 1000;">`;
                modalHtml += '<div class="modal-content" style="background-color: white; border-radius: 5px; width: 80%; max-width: 500px;">';
                modalHtml += `<div class="modal-header" style="padding: 15px; border-bottom: 1px solid #ddd;">${component.content.title}</div>`;
                modalHtml += `<div class="modal-body" style="padding: 15px;">${component.content.content}</div>`;
                modalHtml += `<div class="modal-footer" style="padding: 15px; border-top: 1px solid #ddd; text-align: right;">${component.content.footer}</div>`;
                modalHtml += '</div>';
                modalHtml += '</div>';
                element.innerHTML = modalHtml;
                break;
            case 'alert':
                const alertColors = {
                    'info': { bg: '#d1ecf1', color: '#0c5460', border: '#bee5eb' },
                    'success': { bg: '#d4edda', color: '#155724', border: '#c3e6cb' },
                    'warning': { bg: '#fff3cd', color: '#856404', border: '#ffeeba' },
                    'danger': { bg: '#f8d7da', color: '#721c24', border: '#f5c6cb' }
                };
                const alertStyle = alertColors[component.content.type] || alertColors['info'];
                element.innerHTML = `<div class="alert" style="padding: 15px; border-radius: 4px; background-color: ${alertStyle.bg}; color: ${alertStyle.color}; border: 1px solid ${alertStyle.border};">${component.content.content}</div>`;
                break;
            case 'badge':
                const badgeColors = {
                    'primary': '#007bff',
                    'secondary': '#6c757d',
                    'success': '#28a745',
                    'danger': '#dc3545',
                    'warning': '#ffc107',
                    'info': '#17a2b8'
                };
                const badgeColor = badgeColors[component.content.type] || badgeColors['primary'];
                element.innerHTML = `<span class="badge" style="display: inline-block; padding: 3px 7px; font-size: 12px; font-weight: bold; color: white; background-color: ${badgeColor}; border-radius: 10px;">${component.content.text}</span>`;
                break;
            case 'card':
                element.innerHTML = `
                    <div class="card" style="display: flex; flex-direction: column; border: 1px solid #ddd; border-radius: 4px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <div class="card-header" style="padding: 15px; border-bottom: 1px solid #ddd; font-weight: bold;">${component.content.header}</div>
                        <div class="card-body" style="padding: 15px; flex: 1;">${component.content.body}</div>
                        <div class="card-footer" style="padding: 15px; border-top: 1px solid #ddd;">${component.content.footer}</div>
                    </div>
                `;
                break;
            case 'progress':
                const percentage = (component.content.value / component.content.max) * 100;
                element.innerHTML = `
                    <div class="progress-bar" style="height: 20px; background-color: #e9ecef; border-radius: 4px; overflow: hidden;">
                        <div class="progress-fill" style="height: 100%; background-color: #4CAF50; width: ${percentage}%;"></div>
                        ${component.content.showText ? `<div style="position: absolute; width: 100%; text-align: center; line-height: 20px;">${percentage}%</div>` : ''}
                    </div>
                `;
                break;
            case 'spinner':
                const spinnerClass = component.content.type === 'grow' ? 'spinner-grow' : 'spinner-border';
                element.innerHTML = `<div class="${spinnerClass}" style="width: 40px; height: 40px; border: 4px solid rgba(0,0,0,0.1); border-radius: 50%; border-top-color: #007bff; animation: spin 1s linear infinite;"></div>`;
                break;
        }
    }
    
    addResizeHandles(element) {
        const handles = ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'];
        
        handles.forEach(position => {
            const handle = document.createElement('div');
            handle.className = `resize-handle ${position}`;
            
            handle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                this.startResize(e, element, position);
            });
            
            element.appendChild(handle);
        });
    }
    
    addComponentEventListeners(element, component) {
        // 点击选择组件
        element.addEventListener('click', (e) => {
            e.stopPropagation();
            this.selectComponent(component);
        });
        
        // 右键菜单
        element.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.showContextMenu(e, component);
        });
        
        // 拖拽移动
        element.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('resize-handle')) return;
            
            e.preventDefault();
            this.startDrag(e, component);
        });
    }
    
    startDrag(e, component) {
        this.isDragging = true;
        this.draggedComponent = component;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.componentStartX = component.x;
        this.componentStartY = component.y;
        
        document.addEventListener('mousemove', this.handleDrag);
        document.addEventListener('mouseup', this.endDrag);
    }
    
    handleDrag = (e) => {
        if (!this.isDragging || !this.draggedComponent) return;
        
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;
        
        this.draggedComponent.x = this.componentStartX + dx;
        this.draggedComponent.y = this.componentStartY + dy;
        
        // 确保组件在画布内
        const element = document.getElementById(this.draggedComponent.id);
        const canvasRect = this.canvas.getBoundingClientRect();
        
        this.draggedComponent.x = Math.max(0, Math.min(this.draggedComponent.x, canvasRect.width - element.offsetWidth));
        this.draggedComponent.y = Math.max(0, Math.min(this.draggedComponent.y, canvasRect.height - element.offsetHeight));
        
        element.style.left = `${this.draggedComponent.x}px`;
        element.style.top = `${this.draggedComponent.y}px`;
        
        // 显示对齐辅助线
        this.showAlignLines(this.draggedComponent);
        
        // 更新属性面板
        this.updatePropertiesPanel(this.draggedComponent);
    }
    
    endDrag = () => {
        if (this.isDragging) {
            this.isDragging = false;
            this.hideAlignLines();
            this.draggedComponent = null;
            this.saveToHistory();
        }
        
        document.removeEventListener('mousemove', this.handleDrag);
        document.removeEventListener('mouseup', this.endDrag);
    }
    
    startResize(e, element, position) {
        this.isResizing = true;
        const component = this.components.find(c => c.id === element.id);
        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = element.offsetWidth;
        const startHeight = element.offsetHeight;
        const startLeft = element.offsetLeft;
        const startTop = element.offsetTop;
        
        const handleResize = (e) => {
            if (!this.isResizing) return;
            
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            
            switch (position) {
                case 'se':
                    component.width = Math.max(50, startWidth + dx);
                    component.height = Math.max(30, startHeight + dy);
                    break;
                case 'sw':
                    component.x = Math.min(startLeft + startWidth - 50, startLeft + dx);
                    component.width = Math.max(50, startWidth - dx);
                    component.height = Math.max(30, startHeight + dy);
                    break;
                case 'ne':
                    component.y = Math.min(startTop + startHeight - 30, startTop + dy);
                    component.width = Math.max(50, startWidth + dx);
                    component.height = Math.max(30, startHeight - dy);
                    break;
                case 'nw':
                    component.x = Math.min(startLeft + startWidth - 50, startLeft + dx);
                    component.y = Math.min(startTop + startHeight - 30, startTop + dy);
                    component.width = Math.max(50, startWidth - dx);
                    component.height = Math.max(30, startHeight - dy);
                    break;
                case 'n':
                    component.y = Math.min(startTop + startHeight - 30, startTop + dy);
                    component.height = Math.max(30, startHeight - dy);
                    break;
                case 's':
                    component.height = Math.max(30, startHeight + dy);
                    break;
                case 'e':
                    component.width = Math.max(50, startWidth + dx);
                    break;
                case 'w':
                    component.x = Math.min(startLeft + startWidth - 50, startLeft + dx);
                    component.width = Math.max(50, startWidth - dx);
                    break;
            }
            
            element.style.left = `${component.x}px`;
            element.style.top = `${component.y}px`;
            element.style.width = `${component.width}px`;
            element.style.minHeight = `${component.height}px`;
            
            // 更新属性面板
            this.updatePropertiesPanel(component);
        };
        
        const endResize = () => {
            this.isResizing = false;
            this.saveToHistory();
            document.removeEventListener('mousemove', handleResize);
            document.removeEventListener('mouseup', endResize);
        };
        
        document.addEventListener('mousemove', handleResize);
        document.addEventListener('mouseup', endResize);
    }
    
    showAlignLines(component) {
        const element = document.getElementById(component.id);
        const elementRect = element.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        const threshold = 5; // 对齐阈值
        
        // 获取所有其他组件
        const otherComponents = this.components.filter(c => c.id !== component.id);
        
        // 检查垂直对齐
        for (const other of otherComponents) {
            const otherElement = document.getElementById(other.id);
            const otherRect = otherElement.getBoundingClientRect();
            
            // 检查水平中心线对齐
            const centerYDiff = Math.abs((elementRect.top + elementRect.height / 2) - (otherRect.top + otherRect.height / 2));
            if (centerYDiff < threshold) {
                const lineY = otherRect.top + otherRect.height / 2 - canvasRect.top;
                this.hLine.style.top = `${lineY}px`;
                this.hLine.style.display = 'block';
                break;
            }
            
            // 检查顶部对齐
            const topDiff = Math.abs(elementRect.top - otherRect.top);
            if (topDiff < threshold) {
                const lineY = otherRect.top - canvasRect.top;
                this.hLine.style.top = `${lineY}px`;
                this.hLine.style.display = 'block';
                break;
            }
            
            // 检查底部对齐
            const bottomDiff = Math.abs(elementRect.bottom - otherRect.bottom);
            if (bottomDiff < threshold) {
                const lineY = otherRect.bottom - canvasRect.top;
                this.hLine.style.top = `${lineY}px`;
                this.hLine.style.display = 'block';
                break;
            }
        }
        
        // 检查水平对齐
        for (const other of otherComponents) {
            const otherElement = document.getElementById(other.id);
            const otherRect = otherElement.getBoundingClientRect();
            
            // 检查垂直中心线对齐
            const centerXDiff = Math.abs((elementRect.left + elementRect.width / 2) - (otherRect.left + otherRect.width / 2));
            if (centerXDiff < threshold) {
                const lineX = otherRect.left + otherRect.width / 2 - canvasRect.left;
                this.vLine.style.left = `${lineX}px`;
                this.vLine.style.display = 'block';
                break;
            }
            
            // 检查左侧对齐
            const leftDiff = Math.abs(elementRect.left - otherRect.left);
            if (leftDiff < threshold) {
                const lineX = otherRect.left - canvasRect.left;
                this.vLine.style.left = `${lineX}px`;
                this.vLine.style.display = 'block';
                break;
            }
            
            // 检查右侧对齐
            const rightDiff = Math.abs(elementRect.right - otherRect.right);
            if (rightDiff < threshold) {
                const lineX = otherRect.right - canvasRect.left;
                this.vLine.style.left = `${lineX}px`;
                this.vLine.style.display = 'block';
                break;
            }
        }
    }
    
    hideAlignLines() {
        this.hLine.style.display = 'none';
        this.vLine.style.display = 'none';
    }
    
    selectComponent(component) {
        // 移除所有选中状态
        document.querySelectorAll('.canvas-component').forEach(el => {
            el.classList.remove('selected');
        });
        
        // 添加选中状态
        const element = document.getElementById(component.id);
        element.classList.add('selected');
        
        // 更新选中组件
        this.selectedComponent = component;
        
        // 更新属性面板
        this.updatePropertiesPanel(component);
    }
    
    deselectAll() {
        document.querySelectorAll('.canvas-component').forEach(el => {
            el.classList.remove('selected');
        });
        
        this.selectedComponent = null;
        this.propertiesPanel.innerHTML = '<div class="no-selection">请选择一个组件以编辑属性</div>';
    }
    
    updatePropertiesPanel(component) {
        if (!component) return;
        
        let html = `
            <div class="property-group">
                <h4>位置与尺寸</h4>
                <div class="property-row">
                    <label class="property-label">X坐标:</label>
                    <input type="number" class="property-input" id="prop-x" value="${component.x}">
                </div>
                <div class="property-row">
                    <label class="property-label">Y坐标:</label>
                    <input type="number" class="property-input" id="prop-y" value="${component.y}">
                </div>
                <div class="property-row">
                    <label class="property-label">宽度:</label>
                    <input type="number" class="property-input" id="prop-width" value="${component.width}">
                </div>
                <div class="property-row">
                    <label class="property-label">高度:</label>
                    <input type="number" class="property-input" id="prop-height" value="${component.height}">
                </div>
            </div>
        `;
        
        // 根据组件类型添加特定的内容编辑器
        html += this.getComponentSpecificProperties(component);
        
        // 添加通用样式属性
        html += `
            <div class="property-group">
                <h4>样式</h4>
                <div class="property-row">
                    <label class="property-label">字体大小:</label>
                    <input type="text" class="property-input" id="prop-fontSize" value="${component.styles.fontSize}">
                </div>
                <div class="property-row">
                    <label class="property-label">字体系列:</label>
                    <input type="text" class="property-input" id="prop-fontFamily" value="${component.styles.fontFamily}">
                </div>
                <div class="property-row">
                    <label class="property-label">文字颜色:</label>
                    <input type="color" class="property-input color-input" id="prop-color" value="${component.styles.color}">
                </div>
                <div class="property-row">
                    <label class="property-label">背景颜色:</label>
                    <input type="color" class="property-input color-input" id="prop-backgroundColor" value="${component.styles.backgroundColor}">
                </div>
                <div class="property-row">
                    <label class="property-label">边框宽度:</label>
                    <input type="text" class="property-input" id="prop-borderWidth" value="${component.styles.borderWidth}">
                </div>
                <div class="property-row">
                    <label class="property-label">边框样式:</label>
                    <select class="property-input" id="prop-borderStyle">
                        <option value="none" ${component.styles.borderStyle === 'none' ? 'selected' : ''}>无边框</option>
                        <option value="solid" ${component.styles.borderStyle === 'solid' ? 'selected' : ''}>实线</option>
                        <option value="dashed" ${component.styles.borderStyle === 'dashed' ? 'selected' : ''}>虚线</option>
                        <option value="dotted" ${component.styles.borderStyle === 'dotted' ? 'selected' : ''}>点线</option>
                    </select>
                </div>
                <div class="property-row">
                    <label class="property-label">边框颜色:</label>
                    <input type="color" class="property-input color-input" id="prop-borderColor" value="${component.styles.borderColor}">
                </div>
                <div class="property-row">
                    <label class="property-label">圆角:</label>
                    <input type="text" class="property-input" id="prop-borderRadius" value="${component.styles.borderRadius}">
                </div>
                <div class="property-row">
                    <label class="property-label">内边距:</label>
                    <input type="text" class="property-input" id="prop-padding" value="${component.styles.padding}">
                </div>
                <div class="property-row">
                    <label class="property-label">外边距:</label>
                    <input type="text" class="property-input" id="prop-margin" value="${component.styles.margin}">
                </div>
                <div class="property-row">
                    <label class="property-label">文本对齐:</label>
                    <select class="property-input" id="prop-textAlign">
                        <option value="left" ${component.styles.textAlign === 'left' ? 'selected' : ''}>左对齐</option>
                        <option value="center" ${component.styles.textAlign === 'center' ? 'selected' : ''}>居中</option>
                        <option value="right" ${component.styles.textAlign === 'right' ? 'selected' : ''}>右对齐</option>
                    </select>
                </div>
                <div class="property-row">
                    <label class="property-label">层级:</label>
                    <input type="number" class="property-input" id="prop-zIndex" value="${component.styles.zIndex}">
                </div>
            </div>
        `;
        
        this.propertiesPanel.innerHTML = html;
        
        // 添加属性变更事件监听器
        this.setupPropertyListeners(component);
    }
    
    getComponentSpecificProperties(component) {
        switch (component.type) {
            case 'text':
            case 'heading':
            case 'paragraph':
            case 'input':
            case 'textarea':
                return `
                    <div class="property-group">
                        <h4>内容</h4>
                        <div class="property-row">
                            <label class="property-label">内容:</label>
                            <textarea class="property-input" id="prop-content">${component.content}</textarea>
                        </div>
                    </div>
                `;
                
            case 'button':
                return `
                    <div class="property-group">
                        <h4>内容</h4>
                        <div class="property-row">
                            <label class="property-label">按钮文本:</label>
                            <input type="text" class="property-input" id="prop-content" value="${component.content}">
                        </div>
                    </div>
                `;
                
            case 'link':
                return `
                    <div class="property-group">
                        <h4>链接属性</h4>
                        <div class="property-row">
                            <label class="property-label">链接文本:</label>
                            <input type="text" class="property-input" id="prop-link-text" value="${component.content.text}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">链接地址:</label>
                            <input type="text" class="property-input" id="prop-link-url" value="${component.content.url}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">打开方式:</label>
                            <select class="property-input" id="prop-link-target">
                                <option value="_self" ${component.content.target === '_self' ? 'selected' : ''}>当前窗口</option>
                                <option value="_blank" ${component.content.target === '_blank' ? 'selected' : ''}>新窗口</option>
                            </select>
                        </div>
                    </div>
                `;
                
            case 'image':
                return `
                    <div class="property-group">
                        <h4>图片属性</h4>
                        <div class="property-row">
                            <label class="property-label">图片URL:</label>
                            <input type="text" class="property-input" id="prop-image-src" value="${component.content}">
                        </div>
                    </div>
                `;
                
            case 'video':
                return `
                    <div class="property-group">
                        <h4>视频属性</h4>
                        <div class="property-row">
                            <label class="property-label">视频URL:</label>
                            <input type="text" class="property-input" id="prop-video-src" value="${component.content.src}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">封面图片:</label>
                            <input type="text" class="property-input" id="prop-video-poster" value="${component.content.poster}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">显示控制条:</label>
                            <select class="property-input" id="prop-video-controls">
                                <option value="true" ${component.content.controls ? 'selected' : ''}>显示</option>
                                <option value="false" ${!component.content.controls ? 'selected' : ''}>隐藏</option>
                            </select>
                        </div>
                    </div>
                `;
                
            case 'audio':
                return `
                    <div class="property-group">
                        <h4>音频属性</h4>
                        <div class="property-row">
                            <label class="property-label">音频URL:</label>
                            <input type="text" class="property-input" id="prop-audio-src" value="${component.content.src}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">显示控制条:</label>
                            <select class="property-input" id="prop-audio-controls">
                                <option value="true" ${component.content.controls ? 'selected' : ''}>显示</option>
                                <option value="false" ${!component.content.controls ? 'selected' : ''}>隐藏</option>
                            </select>
                        </div>
                    </div>
                `;
                
            case 'list':
                let listItems = '';
                component.content.items.forEach((item, index) => {
                    listItems += `
                        <div class="list-item-row" style="display: flex; margin-bottom: 10px;">
                            <input type="text" class="property-input" id="prop-list-item-${index}" value="${item}" style="flex: 1;">
                            <button class="btn btn-secondary" onclick="easymakeEditor.removeListItem(${index})" style="margin-left: 5px;">删除</button>
                        </div>
                    `;
                });
                
                return `
                    <div class="property-group">
                        <h4>列表属性</h4>
                        <div class="property-row">
                            <label class="property-label">列表类型:</label>
                            <select class="property-input" id="prop-list-type">
                                <option value="ul" ${component.content.type === 'ul' ? 'selected' : ''}>无序列表</option>
                                <option value="ol" ${component.content.type === 'ol' ? 'selected' : ''}>有序列表</option>
                            </select>
                        </div>
                        <div class="property-row">
                            <label class="property-label">列表项:</label>
                            <div>${listItems}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addListItem()">添加列表项</button>
                        </div>
                    </div>
                `;
                
            case 'table':
                let tableHeaders = '';
                component.content.headers.forEach((header, index) => {
                    tableHeaders += `<input type="text" class="property-input" id="prop-table-header-${index}" value="${header}" style="margin-bottom: 5px;">`;
                });
                
                let tableRows = '';
                component.content.rows.forEach((row, rowIndex) => {
                    tableRows += `<div class="table-row" style="margin-bottom: 5px;">`;
                    row.forEach((cell, cellIndex) => {
                        tableRows += `<input type="text" class="property-input" id="prop-table-cell-${rowIndex}-${cellIndex}" value="${cell}" style="width: calc(50% - 5px); margin-right: 5px;">`;
                    });
                    tableRows += `</div>`;
                });
                
                return `
                    <div class="property-group">
                        <h4>表格属性</h4>
                        <div class="property-row">
                            <label class="property-label">表头:</label>
                            <div>${tableHeaders}</div>
                        </div>
                        <div class="property-row">
                            <label class="property-label">数据行:</label>
                            <div>${tableRows}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addTableRow()">添加行</button>
                        </div>
                    </div>
                `;
                
            case 'navigation':
                let navItems = '';
                component.content.items.forEach((item, index) => {
                    navItems += `
                        <div class="nav-item-row" style="display: flex; margin-bottom: 10px;">
                            <input type="text" class="property-input" id="prop-nav-text-${index}" value="${item.text}" style="flex: 1; margin-right: 5px;">
                            <input type="text" class="property-input" id="prop-nav-url-${index}" value="${item.url}" style="flex: 1; margin-right: 5px;">
                            <button class="btn btn-secondary" onclick="easymakeEditor.removeNavItem(${index})" style="margin-left: 5px;">删除</button>
                        </div>
                    `;
                });
                
                return `
                    <div class="property-group">
                        <h4>导航属性</h4>
                        <div class="property-row">
                            <label class="property-label">导航方向:</label>
                            <select class="property-input" id="prop-nav-orientation">
                                <option value="horizontal" ${component.content.orientation === 'horizontal' ? 'selected' : ''}>水平</option>
                                <option value="vertical" ${component.content.orientation === 'vertical' ? 'selected' : ''}>垂直</option>
                            </select>
                        </div>
                        <div class="property-row">
                            <label class="property-label">导航项:</label>
                            <div style="margin-bottom: 10px;">
                                <div style="display: flex; margin-bottom: 5px; font-weight: bold;">
                                    <span style="flex: 1; margin-right: 5px;">文本</span>
                                    <span style="flex: 1; margin-right: 5px;">链接</span>
                                </div>
                            </div>
                            <div>${navItems}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addNavItem()">添加导航项</button>
                        </div>
                    </div>
                `;
                
            case 'tabs':
                let tabsItems = '';
                component.content.tabs.forEach((tab, index) => {
                    tabsItems += `
                        <div class="tab-item-row" style="border: 1px solid #ddd; padding: 10px; margin-bottom: 10px;">
                            <div class="property-row" style="margin-bottom: 5px;">
                                <label class="property-label">选项卡标题:</label>
                                <input type="text" class="property-input" id="prop-tab-title-${index}" value="${tab.title}">
                            </div>
                            <div class="property-row" style="margin-bottom: 5px;">
                                <label class="property-label">选项卡内容:</label>
                                <textarea class="property-input" id="prop-tab-content-${index}">${tab.content}</textarea>
                            </div>
                            <div class="property-row">
                                <label class="property-label">当前激活:</label>
                                <input type="checkbox" id="prop-tab-active-${index}" ${tab.active ? 'checked' : ''} onchange="easymakeEditor.setActiveTab(${index})">
                            </div>
                            <button class="btn btn-secondary" onclick="easymakeEditor.removeTab(${index})">删除选项卡</button>
                        </div>
                    `;
                });
                
                return `
                    <div class="property-group">
                        <h4>选项卡属性</h4>
                        <div class="property-row">
                            <label class="property-label">选项卡:</label>
                            <div>${tabsItems}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addTab()">添加选项卡</button>
                        </div>
                    </div>
                `;
                
            case 'accordion':
                let accordionItems = '';
                component.content.items.forEach((item, index) => {
                    accordionItems += `
                        <div class="accordion-item-row" style="border: 1px solid #ddd; padding: 10px; margin-bottom: 10px;">
                            <div class="property-row" style="margin-bottom: 5px;">
                                <label class="property-label">手风琴标题:</label>
                                <input type="text" class="property-input" id="prop-accordion-title-${index}" value="${item.title}">
                            </div>
                            <div class="property-row" style="margin-bottom: 5px;">
                                <label class="property-label">手风琴内容:</label>
                                <textarea class="property-input" id="prop-accordion-content-${index}">${item.content}</textarea>
                            </div>
                            <div class="property-row">
                                <label class="property-label">默认展开:</label>
                                <input type="checkbox" id="prop-accordion-expanded-${index}" ${item.expanded ? 'checked' : ''}>
                            </div>
                            <button class="btn btn-secondary" onclick="easymakeEditor.removeAccordionItem(${index})">删除项</button>
                        </div>
                    `;
                });
                
                return `
                    <div class="property-group">
                        <h4>手风琴属性</h4>
                        <div class="property-row">
                            <label class="property-label">手风琴项:</label>
                            <div>${accordionItems}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addAccordionItem()">添加手风琴项</button>
                        </div>
                    </div>
                `;
                
            case 'modal':
                return `
                    <div class="property-group">
                        <h4>模态框属性</h4>
                        <div class="property-row">
                            <label class="property-label">触发按钮文本:</label>
                            <input type="text" class="property-input" id="prop-modal-trigger" value="${component.content.trigger}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">模态框标题:</label>
                            <input type="text" class="property-input" id="prop-modal-title" value="${component.content.title}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">模态框内容:</label>
                            <textarea class="property-input" id="prop-modal-content">${component.content.content}</textarea>
                        </div>
                        <div class="property-row">
                            <label class="property-label">模态框底部:</label>
                            <textarea class="property-input" id="prop-modal-footer">${component.content.footer}</textarea>
                        </div>
                    </div>
                `;
                
            case 'alert':
                return `
                    <div class="property-group">
                        <h4>提示框属性</h4>
                        <div class="property-row">
                            <label class="property-label">提示类型:</label>
                            <select class="property-input" id="prop-alert-type">
                                <option value="info" ${component.content.type === 'info' ? 'selected' : ''}>信息</option>
                                <option value="success" ${component.content.type === 'success' ? 'selected' : ''}>成功</option>
                                <option value="warning" ${component.content.type === 'warning' ? 'selected' : ''}>警告</option>
                                <option value="danger" ${component.content.type === 'danger' ? 'selected' : ''}>危险</option>
                            </select>
                        </div>
                        <div class="property-row">
                            <label class="property-label">提示内容:</label>
                            <textarea class="property-input" id="prop-alert-content">${component.content.content}</textarea>
                        </div>
                    </div>
                `;
                
            case 'badge':
                return `
                    <div class="property-group">
                        <h4>标签属性</h4>
                        <div class="property-row">
                            <label class="property-label">标签文本:</label>
                            <input type="text" class="property-input" id="prop-badge-text" value="${component.content.text}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">标签类型:</label>
                            <select class="property-input" id="prop-badge-type">
                                <option value="primary" ${component.content.type === 'primary' ? 'selected' : ''}>主要</option>
                                <option value="secondary" ${component.content.type === 'secondary' ? 'selected' : ''}>次要</option>
                                <option value="success" ${component.content.type === 'success' ? 'selected' : ''}>成功</option>
                                <option value="danger" ${component.content.type === 'danger' ? 'selected' : ''}>危险</option>
                                <option value="warning" ${component.content.type === 'warning' ? 'selected' : ''}>警告</option>
                                <option value="info" ${component.content.type === 'info' ? 'selected' : ''}>信息</option>
                            </select>
                        </div>
                    </div>
                `;
                
            case 'card':
                return `
                    <div class="property-group">
                        <h4>卡片属性</h4>
                        <div class="property-row">
                            <label class="property-label">卡片标题:</label>
                            <input type="text" class="property-input" id="prop-card-header" value="${component.content.header}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">卡片内容:</label>
                            <textarea class="property-input" id="prop-card-body">${component.content.body}</textarea>
                        </div>
                        <div class="property-row">
                            <label class="property-label">卡片底部:</label>
                            <textarea class="property-input" id="prop-card-footer">${component.content.footer}</textarea>
                        </div>
                    </div>
                `;
                
            case 'progress':
                return `
                    <div class="property-group">
                        <h4>进度条属性</h4>
                        <div class="property-row">
                            <label class="property-label">当前值:</label>
                            <input type="number" class="property-input" id="prop-progress-value" value="${component.content.value}" min="0" max="${component.content.max}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">最大值:</label>
                            <input type="number" class="property-input" id="prop-progress-max" value="${component.content.max}" min="1">
                        </div>
                        <div class="property-row">
                            <label class="property-label">显示百分比:</label>
                            <select class="property-input" id="prop-progress-showText">
                                <option value="true" ${component.content.showText ? 'selected' : ''}>显示</option>
                                <option value="false" ${!component.content.showText ? 'selected' : ''}>隐藏</option>
                            </select>
                        </div>
                    </div>
                `;
                
            case 'spinner':
                return `
                    <div class="property-group">
                        <h4>加载动画属性</h4>
                        <div class="property-row">
                            <label class="property-label">动画类型:</label>
                            <select class="property-input" id="prop-spinner-type">
                                <option value="border" ${component.content.type === 'border' ? 'selected' : ''}>边框旋转</option>
                                <option value="grow" ${component.content.type === 'grow' ? 'selected' : ''}>增长点</option>
                            </select>
                        </div>
                    </div>
                `;
                
            case 'checkbox':
                return `
                    <div class="property-group">
                        <h4>复选框属性</h4>
                        <div class="property-row">
                            <label class="property-label">复选框ID:</label>
                            <input type="text" class="property-input" id="prop-checkbox-id" value="${component.content.id}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">标签文本:</label>
                            <input type="text" class="property-input" id="prop-checkbox-label" value="${component.content.label}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">默认选中:</label>
                            <input type="checkbox" id="prop-checkbox-checked" ${component.content.checked ? 'checked' : ''}>
                        </div>
                    </div>
                `;
                
            case 'radio':
                let radioOptions = '';
                component.content.options.forEach((option, index) => {
                    radioOptions += `
                        <div class="radio-option-row" style="display: flex; margin-bottom: 10px;">
                            <input type="text" class="property-input" id="prop-radio-id-${index}" value="${option.id}" style="flex: 1; margin-right: 5px;">
                            <input type="text" class="property-input" id="prop-radio-label-${index}" value="${option.label}" style="flex: 1; margin-right: 5px;">
                            <input type="checkbox" id="prop-radio-checked-${index}" ${option.checked ? 'checked' : ''} onchange="easymakeEditor.setRadioOption(${index})">
                            <button class="btn btn-secondary" onclick="easymakeEditor.removeRadioOption(${index})" style="margin-left: 5px;">删除</button>
                        </div>
                    `;
                });
                
                return `
                    <div class="property-group">
                        <h4>单选按钮属性</h4>
                        <div class="property-row">
                            <label class="property-label">按钮组名称:</label>
                            <input type="text" class="property-input" id="prop-radio-name" value="${component.content.name}">
                        </div>
                        <div class="property-row">
                            <label class="property-label">选项:</label>
                            <div style="margin-bottom: 10px;">
                                <div style="display: flex; margin-bottom: 5px; font-weight: bold;">
                                    <span style="flex: 1; margin-right: 5px;">ID</span>
                                    <span style="flex: 1; margin-right: 5px;">标签</span>
                                    <span style="width: 50px; margin-right: 5px;">选中</span>
                                </div>
                            </div>
                            <div>${radioOptions}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addRadioOption()">添加选项</button>
                        </div>
                    </div>
                `;
                
            case 'select':
                let selectOptions = '';
                component.content.options.forEach((option, index) => {
                    selectOptions += `
                        <div class="select-option-row" style="display: flex; margin-bottom: 10px;">
                            <input type="text" class="property-input" id="prop-select-value-${index}" value="${option.value}" style="flex: 1; margin-right: 5px;">
                            <input type="text" class="property-input" id="prop-select-text-${index}" value="${option.text}" style="flex: 1; margin-right: 5px;">
                            <input type="checkbox" id="prop-select-selected-${index}" ${option.selected ? 'checked' : ''} onchange="easymakeEditor.setSelectOption(${index})">
                            <button class="btn btn-secondary" onclick="easymakeEditor.removeSelectOption(${index})" style="margin-left: 5px;">删除</button>
                        </div>
                    `;
                });
                
                return `
                    <div class="property-group">
                        <h4>下拉选择属性</h4>
                        <div class="property-row">
                            <label class="property-label">选项:</label>
                            <div style="margin-bottom: 10px;">
                                <div style="display: flex; margin-bottom: 5px; font-weight: bold;">
                                    <span style="flex: 1; margin-right: 5px;">值</span>
                                    <span style="flex: 1; margin-right: 5px;">文本</span>
                                    <span style="width: 50px; margin-right: 5px;">默认</span>
                                </div>
                            </div>
                            <div>${selectOptions}</div>
                            <button class="btn btn-primary" onclick="easymakeEditor.addSelectOption()">添加选项</button>
                        </div>
                    </div>
                `;
                
            default:
                return `
                    <div class="property-group">
                        <h4>内容</h4>
                        <div class="property-row">
                            <label class="property-label">内容:</label>
                            <textarea class="property-input" id="prop-content">${JSON.stringify(component.content)}</textarea>
                        </div>
                    </div>
                `;
        }
    }
    
    setupPropertyListeners(component) {
        // 位置与尺寸属性
        document.getElementById('prop-x').addEventListener('input', (e) => {
            component.x = parseInt(e.target.value) || 0;
            const element = document.getElementById(component.id);
            element.style.left = `${component.x}px`;
        });
        
        document.getElementById('prop-y').addEventListener('input', (e) => {
            component.y = parseInt(e.target.value) || 0;
            const element = document.getElementById(component.id);
            element.style.top = `${component.y}px`;
        });
        
        document.getElementById('prop-width').addEventListener('input', (e) => {
            component.width = parseInt(e.target.value) || 50;
            const element = document.getElementById(component.id);
            element.style.width = `${component.width}px`;
        });
        
        document.getElementById('prop-height').addEventListener('input', (e) => {
            component.height = parseInt(e.target.value) || 30;
            const element = document.getElementById(component.id);
            element.style.minHeight = `${component.height}px`;
        });
        
        // 根据组件类型设置特定的事件监听器
        this.setupComponentSpecificListeners(component);
        
        // 样式属性
        document.getElementById('prop-fontSize').addEventListener('input', (e) => {
            component.styles.fontSize = e.target.value;
            const element = document.getElementById(component.id);
            element.style.fontSize = component.styles.fontSize;
        });
        
        document.getElementById('prop-fontFamily').addEventListener('input', (e) => {
            component.styles.fontFamily = e.target.value;
            const element = document.getElementById(component.id);
            element.style.fontFamily = component.styles.fontFamily;
        });
        
        document.getElementById('prop-color').addEventListener('input', (e) => {
            component.styles.color = e.target.value;
            const element = document.getElementById(component.id);
            element.style.color = component.styles.color;
        });
        
        document.getElementById('prop-backgroundColor').addEventListener('input', (e) => {
            component.styles.backgroundColor = e.target.value;
            const element = document.getElementById(component.id);
            element.style.backgroundColor = component.styles.backgroundColor;
        });
        
        document.getElementById('prop-borderWidth').addEventListener('input', (e) => {
            component.styles.borderWidth = e.target.value;
            const element = document.getElementById(component.id);
            element.style.borderWidth = component.styles.borderWidth;
        });
        
        document.getElementById('prop-borderStyle').addEventListener('change', (e) => {
            component.styles.borderStyle = e.target.value;
            const element = document.getElementById(component.id);
            element.style.borderStyle = component.styles.borderStyle;
        });
        
        document.getElementById('prop-borderColor').addEventListener('input', (e) => {
            component.styles.borderColor = e.target.value;
            const element = document.getElementById(component.id);
            element.style.borderColor = component.styles.borderColor;
        });
        
        document.getElementById('prop-borderRadius').addEventListener('input', (e) => {
            component.styles.borderRadius = e.target.value;
            const element = document.getElementById(component.id);
            element.style.borderRadius = component.styles.borderRadius;
        });
        
        document.getElementById('prop-padding').addEventListener('input', (e) => {
            component.styles.padding = e.target.value;
            const element = document.getElementById(component.id);
            element.style.padding = component.styles.padding;
        });
        
        document.getElementById('prop-margin').addEventListener('input', (e) => {
            component.styles.margin = e.target.value;
            const element = document.getElementById(component.id);
            element.style.margin = component.styles.margin;
        });
        
        document.getElementById('prop-textAlign').addEventListener('change', (e) => {
            component.styles.textAlign = e.target.value;
            const element = document.getElementById(component.id);
            element.style.textAlign = component.styles.textAlign;
        });
        
        document.getElementById('prop-zIndex').addEventListener('input', (e) => {
            component.styles.zIndex = e.target.value;
            const element = document.getElementById(component.id);
            element.style.zIndex = component.styles.zIndex;
        });
        
        // 在属性更改后保存历史
        const inputs = this.propertiesPanel.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                this.saveToHistory();
            });
        });
    }
    
    setupComponentSpecificListeners(component) {
        const element = document.getElementById(component.id);
        
        // 简单内容类型
        if (['text', 'heading', 'paragraph', 'input', 'textarea', 'button'].includes(component.type)) {
            const contentInput = document.getElementById('prop-content');
            if (contentInput) {
                contentInput.addEventListener('input', (e) => {
                    component.content = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 链接类型
        if (component.type === 'link') {
            const textInput = document.getElementById('prop-link-text');
            const urlInput = document.getElementById('prop-link-url');
            const targetSelect = document.getElementById('prop-link-target');
            
            if (textInput) {
                textInput.addEventListener('input', (e) => {
                    component.content.text = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (urlInput) {
                urlInput.addEventListener('input', (e) => {
                    component.content.url = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (targetSelect) {
                targetSelect.addEventListener('change', (e) => {
                    component.content.target = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 图片类型
        if (component.type === 'image') {
            const srcInput = document.getElementById('prop-image-src');
            if (srcInput) {
                srcInput.addEventListener('input', (e) => {
                    component.content = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 视频类型
        if (component.type === 'video') {
            const srcInput = document.getElementById('prop-video-src');
            const posterInput = document.getElementById('prop-video-poster');
            const controlsSelect = document.getElementById('prop-video-controls');
            
            if (srcInput) {
                srcInput.addEventListener('input', (e) => {
                    component.content.src = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (posterInput) {
                posterInput.addEventListener('input', (e) => {
                    component.content.poster = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (controlsSelect) {
                controlsSelect.addEventListener('change', (e) => {
                    component.content.controls = e.target.value === 'true';
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 音频类型
        if (component.type === 'audio') {
            const srcInput = document.getElementById('prop-audio-src');
            const controlsSelect = document.getElementById('prop-audio-controls');
            
            if (srcInput) {
                srcInput.addEventListener('input', (e) => {
                    component.content.src = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (controlsSelect) {
                controlsSelect.addEventListener('change', (e) => {
                    component.content.controls = e.target.value === 'true';
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 复选框类型
        if (component.type === 'checkbox') {
            const idInput = document.getElementById('prop-checkbox-id');
            const labelInput = document.getElementById('prop-checkbox-label');
            const checkedInput = document.getElementById('prop-checkbox-checked');
            
            if (idInput) {
                idInput.addEventListener('input', (e) => {
                    component.content.id = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (labelInput) {
                labelInput.addEventListener('input', (e) => {
                    component.content.label = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (checkedInput) {
                checkedInput.addEventListener('change', (e) => {
                    component.content.checked = e.target.checked;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 列表类型
        if (component.type === 'list') {
            const typeSelect = document.getElementById('prop-list-type');
            if (typeSelect) {
                typeSelect.addEventListener('change', (e) => {
                    component.content.type = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            // 为每个列表项添加事件监听器
            component.content.items.forEach((item, index) => {
                const itemInput = document.getElementById(`prop-list-item-${index}`);
                if (itemInput) {
                    itemInput.addEventListener('input', (e) => {
                        component.content.items[index] = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
            });
        }
        
        // 导航类型
        if (component.type === 'navigation') {
            const orientationSelect = document.getElementById('prop-nav-orientation');
            if (orientationSelect) {
                orientationSelect.addEventListener('change', (e) => {
                    component.content.orientation = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            // 为每个导航项添加事件监听器
            component.content.items.forEach((item, index) => {
                const textInput = document.getElementById(`prop-nav-text-${index}`);
                const urlInput = document.getElementById(`prop-nav-url-${index}`);
                
                if (textInput) {
                    textInput.addEventListener('input', (e) => {
                        component.content.items[index].text = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
                
                if (urlInput) {
                    urlInput.addEventListener('input', (e) => {
                        component.content.items[index].url = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
            });
        }
        
        // 选项卡类型
        if (component.type === 'tabs') {
            // 为每个选项卡添加事件监听器
            component.content.tabs.forEach((tab, index) => {
                const titleInput = document.getElementById(`prop-tab-title-${index}`);
                const contentInput = document.getElementById(`prop-tab-content-${index}`);
                const activeInput = document.getElementById(`prop-tab-active-${index}`);
                
                if (titleInput) {
                    titleInput.addEventListener('input', (e) => {
                        component.content.tabs[index].title = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
                
                if (contentInput) {
                    contentInput.addEventListener('input', (e) => {
                        component.content.tabs[index].content = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
                
                if (activeInput) {
                    activeInput.addEventListener('change', (e) => {
                        // 当选择新的激活选项卡时，取消其他选项卡的激活状态
                        component.content.tabs.forEach((t, i) => {
                            t.active = i === index;
                        });
                        this.updatePropertiesPanel(component); // 重新渲染属性面板
                        this.setComponentContent(element, component);
                    });
                }
            });
        }
        
        // 手风琴类型
        if (component.type === 'accordion') {
            // 为每个手风琴项添加事件监听器
            component.content.items.forEach((item, index) => {
                const titleInput = document.getElementById(`prop-accordion-title-${index}`);
                const contentInput = document.getElementById(`prop-accordion-content-${index}`);
                const expandedInput = document.getElementById(`prop-accordion-expanded-${index}`);
                
                if (titleInput) {
                    titleInput.addEventListener('input', (e) => {
                        component.content.items[index].title = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
                
                if (contentInput) {
                    contentInput.addEventListener('input', (e) => {
                        component.content.items[index].content = e.target.value;
                        this.setComponentContent(element, component);
                    });
                }
                
                if (expandedInput) {
                    expandedInput.addEventListener('change', (e) => {
                        component.content.items[index].expanded = e.target.checked;
                        this.setComponentContent(element, component);
                    });
                }
            });
        }
        
        // 模态框类型
        if (component.type === 'modal') {
            const triggerInput = document.getElementById('prop-modal-trigger');
            const titleInput = document.getElementById('prop-modal-title');
            const contentInput = document.getElementById('prop-modal-content');
            const footerInput = document.getElementById('prop-modal-footer');
            
            if (triggerInput) {
                triggerInput.addEventListener('input', (e) => {
                    component.content.trigger = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (titleInput) {
                titleInput.addEventListener('input', (e) => {
                    component.content.title = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (contentInput) {
                contentInput.addEventListener('input', (e) => {
                    component.content.content = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (footerInput) {
                footerInput.addEventListener('input', (e) => {
                    component.content.footer = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 提示框类型
        if (component.type === 'alert') {
            const typeSelect = document.getElementById('prop-alert-type');
            const contentInput = document.getElementById('prop-alert-content');
            
            if (typeSelect) {
                typeSelect.addEventListener('change', (e) => {
                    component.content.type = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (contentInput) {
                contentInput.addEventListener('input', (e) => {
                    component.content.content = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 标签类型
        if (component.type === 'badge') {
            const textInput = document.getElementById('prop-badge-text');
            const typeSelect = document.getElementById('prop-badge-type');
            
            if (textInput) {
                textInput.addEventListener('input', (e) => {
                    component.content.text = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (typeSelect) {
                typeSelect.addEventListener('change', (e) => {
                    component.content.type = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 卡片类型
        if (component.type === 'card') {
            const headerInput = document.getElementById('prop-card-header');
            const bodyInput = document.getElementById('prop-card-body');
            const footerInput = document.getElementById('prop-card-footer');
            
            if (headerInput) {
                headerInput.addEventListener('input', (e) => {
                    component.content.header = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (bodyInput) {
                bodyInput.addEventListener('input', (e) => {
                    component.content.body = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
            
            if (footerInput) {
                footerInput.addEventListener('input', (e) => {
                    component.content.footer = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 进度条类型
        if (component.type === 'progress') {
            const valueInput = document.getElementById('prop-progress-value');
            const maxInput = document.getElementById('prop-progress-max');
            const showTextSelect = document.getElementById('prop-progress-showText');
            
            if (valueInput) {
                valueInput.addEventListener('input', (e) => {
                    component.content.value = parseInt(e.target.value) || 0;
                    this.setComponentContent(element, component);
                });
            }
            
            if (maxInput) {
                maxInput.addEventListener('input', (e) => {
                    component.content.max = parseInt(e.target.value) || 100;
                    this.setComponentContent(element, component);
                });
            }
            
            if (showTextSelect) {
                showTextSelect.addEventListener('change', (e) => {
                    component.content.showText = e.target.value === 'true';
                    this.setComponentContent(element, component);
                });
            }
        }
        
        // 加载动画类型
        if (component.type === 'spinner') {
            const typeSelect = document.getElementById('prop-spinner-type');
            if (typeSelect) {
                typeSelect.addEventListener('change', (e) => {
                    component.content.type = e.target.value;
                    this.setComponentContent(element, component);
                });
            }
        }
    }
    
    // 添加列表项
    addListItem() {
        if (!this.selectedComponent || this.selectedComponent.type !== 'list') return;
        
        this.selectedComponent.content.items.push('新列表项');
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 删除列表项
    removeListItem(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'list') return;
        
        this.selectedComponent.content.items.splice(index, 1);
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 添加导航项
    addNavItem() {
        if (!this.selectedComponent || this.selectedComponent.type !== 'navigation') return;
        
        this.selectedComponent.content.items.push({ text: '新导航项', url: '#' });
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 删除导航项
    removeNavItem(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'navigation') return;
        
        this.selectedComponent.content.items.splice(index, 1);
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 添加选项卡
    addTab() {
        if (!this.selectedComponent || this.selectedComponent.type !== 'tabs') return;
        
        this.selectedComponent.content.tabs.push({ 
            title: '新选项卡', 
            content: '新选项卡的内容', 
            active: false 
        });
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 删除选项卡
    removeTab(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'tabs') return;
        
        // 如果删除的是当前激活的选项卡，则激活第一个选项卡
        if (this.selectedComponent.content.tabs[index].active && this.selectedComponent.content.tabs.length > 1) {
            this.selectedComponent.content.tabs[0].active = true;
        }
        
        this.selectedComponent.content.tabs.splice(index, 1);
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 设置激活选项卡
    setActiveTab(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'tabs') return;
        
        this.selectedComponent.content.tabs.forEach((tab, i) => {
            tab.active = i === index;
        });
    }
    
    // 添加手风琴项
    addAccordionItem() {
        if (!this.selectedComponent || this.selectedComponent.type !== 'accordion') return;
        
        this.selectedComponent.content.items.push({ 
            title: '新手风琴项', 
            content: '新手风琴项的内容', 
            expanded: false 
        });
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 删除手风琴项
    removeAccordionItem(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'accordion') return;
        
        this.selectedComponent.content.items.splice(index, 1);
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 添加单选按钮选项
    addRadioOption() {
        if (!this.selectedComponent || this.selectedComponent.type !== 'radio') return;
        
        this.selectedComponent.content.options.push({ 
            id: `radio${this.selectedComponent.content.options.length + 1}`, 
            label: '新选项', 
            checked: false 
        });
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 删除单选按钮选项
    removeRadioOption(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'radio') return;
        
        // 如果删除的是当前选中的选项，则选中第一个选项
        if (this.selectedComponent.content.options[index].checked && this.selectedComponent.content.options.length > 1) {
            this.selectedComponent.content.options[0].checked = true;
        }
        
        this.selectedComponent.content.options.splice(index, 1);
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 设置单选按钮选项
    setRadioOption(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'radio') return;
        
        this.selectedComponent.content.options.forEach((option, i) => {
            option.checked = i === index;
        });
    }
    
    // 添加下拉选择选项
    addSelectOption() {
        if (!this.selectedComponent || this.selectedComponent.type !== 'select') return;
        
        this.selectedComponent.content.options.push({ 
            value: `option${this.selectedComponent.content.options.length + 1}`, 
            text: '新选项', 
            selected: false 
        });
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 删除下拉选择选项
    removeSelectOption(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'select') return;
        
        // 如果删除的是当前选中的选项，则选中第一个选项
        if (this.selectedComponent.content.options[index].selected && this.selectedComponent.content.options.length > 1) {
            this.selectedComponent.content.options[0].selected = true;
        }
        
        this.selectedComponent.content.options.splice(index, 1);
        this.updatePropertiesPanel(this.selectedComponent);
        const element = document.getElementById(this.selectedComponent.id);
        this.setComponentContent(element, this.selectedComponent);
    }
    
    // 设置下拉选择选项
    setSelectOption(index) {
        if (!this.selectedComponent || this.selectedComponent.type !== 'select') return;
        
        this.selectedComponent.content.options.forEach((option, i) => {
            option.selected = i === index;
        });
    }
    
    setupPropertiesPanelResize() {
        const propertiesPanel = document.querySelector('.properties-panel');
        const resizeHandle = document.querySelector('.resize-handle-panel');
        let isResizing = false;
        let startX = 0;
        let startWidth = 0;
        
        resizeHandle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startX = e.clientX;
            startWidth = propertiesPanel.offsetWidth;
            
            document.body.style.cursor = 'ew-resize';
            document.body.style.userSelect = 'none';
            
            e.preventDefault();
            e.stopPropagation();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            
            const deltaX = startX - e.clientX;
            const newWidth = startWidth + deltaX;
            
            // 限制最小和最大宽度
            if (newWidth >= 200 && newWidth <= 500) {
                propertiesPanel.style.width = `${newWidth}px`;
            }
        });
        
        document.addEventListener('mouseup', () => {
            if (isResizing) {
                isResizing = false;
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
            }
        });
    }
    

    
    showContextMenu(e, component) {
        this.selectComponent(component);
        
        this.contextMenu.style.left = `${e.clientX}px`;
        this.contextMenu.style.top = `${e.clientY}px`;
        this.contextMenu.style.display = 'block';
    }
    
    editComponent() {
        if (!this.selectedComponent) return;
        
        // 简单实现：将组件变为可编辑状态
        const element = document.getElementById(this.selectedComponent.id);
        const inputElement = element.querySelector('input, textarea');
        
        if (inputElement) {
            inputElement.focus();
        } else {
            element.contentEditable = true;
            element.focus();
        }
        
        // 当编辑完成时，更新内容
        const handleEditComplete = () => {
            if (element.contentEditable === 'true') {
                this.selectedComponent.content = element.textContent;
                element.contentEditable = false;
                this.updatePropertiesPanel(this.selectedComponent);
                this.saveToHistory();
            }
            
            element.removeEventListener('blur', handleEditComplete);
        };
        
        element.addEventListener('blur', handleEditComplete);
    }
    
    duplicateComponent() {
        if (!this.selectedComponent) return;
        
        const newComponent = {
            ...this.selectedComponent,
            id: `component-${this.componentIdCounter++}`,
            x: this.selectedComponent.x + 20,
            y: this.selectedComponent.y + 20
        };
        
        this.components.push(newComponent);
        this.renderComponent(newComponent);
        this.selectComponent(newComponent);
        this.saveToHistory();
    }
    
    deleteComponent() {
        if (!this.selectedComponent) return;
        
        const element = document.getElementById(this.selectedComponent.id);
        element.remove();
        
        this.components = this.components.filter(c => c.id !== this.selectedComponent.id);
        this.selectedComponent = null;
        this.propertiesPanel.innerHTML = '<div class="no-selection">请选择一个组件以编辑属性</div>';
        
        this.saveToHistory();
    }
    
    bringToFront() {
        if (!this.selectedComponent) return;
        
        const maxZIndex = Math.max(...this.components.map(c => parseInt(c.styles.zIndex)));
        this.selectedComponent.styles.zIndex = maxZIndex + 1;
        
        const element = document.getElementById(this.selectedComponent.id);
        element.style.zIndex = this.selectedComponent.styles.zIndex;
        
        this.updatePropertiesPanel(this.selectedComponent);
        this.saveToHistory();
    }
    
    sendToBack() {
        if (!this.selectedComponent) return;
        
        const minZIndex = Math.min(...this.components.map(c => parseInt(c.styles.zIndex)));
        this.selectedComponent.styles.zIndex = minZIndex - 1;
        
        const element = document.getElementById(this.selectedComponent.id);
        element.style.zIndex = this.selectedComponent.styles.zIndex;
        
        this.updatePropertiesPanel(this.selectedComponent);
        this.saveToHistory();
    }
    
    copyComponent() {
        if (!this.selectedComponent) return;
        
        localStorage.setItem('copiedComponent', JSON.stringify(this.selectedComponent));
    }
    
    pasteComponent() {
        const copiedComponentJson = localStorage.getItem('copiedComponent');
        if (!copiedComponentJson) return;
        
        const copiedComponent = JSON.parse(copiedComponentJson);
        const newComponent = {
            ...copiedComponent,
            id: `component-${this.componentIdCounter++}`,
            x: copiedComponent.x + 20,
            y: copiedComponent.y + 20
        };
        
        this.components.push(newComponent);
        this.renderComponent(newComponent);
        this.selectComponent(newComponent);
        this.saveToHistory();
    }
    
    newProject() {
        if (confirm('确定要新建项目吗？当前未保存的更改将丢失。')) {
            this.clearCanvas();
        }
    }
    
    clearCanvas() {
        this.canvas.innerHTML = '';
        this.components = [];
        this.selectedComponent = null;
        this.componentIdCounter = 0;
        this.propertiesPanel.innerHTML = '<div class="no-selection">请选择一个组件以编辑属性</div>';
        this.saveToHistory();
    }
    
    saveProject() {
        this.saveToLocalStorage();
        alert('项目已保存到浏览器本地存储');
    }
    
    saveToLocalStorage() {
        const projectData = {
            components: this.components,
            componentIdCounter: this.componentIdCounter
        };
        
        localStorage.setItem('easymake_project', JSON.stringify(projectData));
    }
    
    loadProjectFromLocalStorage() {
        const projectDataJson = localStorage.getItem('easymake_project');
        if (!projectDataJson) return;
        
        const projectData = JSON.parse(projectDataJson);
        this.components = projectData.components || [];
        this.componentIdCounter = projectData.componentIdCounter || 0;
        
        // 重新渲染所有组件
        this.canvas.innerHTML = '';
        this.components.forEach(component => {
            this.renderComponent(component);
        });
    }
    
    loadProject() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const projectData = JSON.parse(event.target.result);
                    this.loadProjectData(projectData);
                } catch (error) {
                    alert('文件格式错误，无法加载项目');
                }
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    }
    
    loadProjectData(projectData) {
        this.clearCanvas();
        
        this.components = projectData.components || [];
        this.componentIdCounter = projectData.componentIdCounter || 0;
        
        // 重新渲染所有组件
        this.components.forEach(component => {
            this.renderComponent(component);
        });
    }
    
    exportJson() {
        const projectData = {
            components: this.components,
            componentIdCounter: this.componentIdCounter
        };
        
        const dataStr = JSON.stringify(projectData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = 'easymake_project.json';
        link.click();
    }
    
    importJson(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const projectData = JSON.parse(event.target.result);
                this.loadProjectData(projectData);
            } catch (error) {
                alert('文件格式错误，无法导入项目');
            }
        };
        
        reader.readAsText(file);
    }
    
    saveToHistory() {
        // 删除当前步骤之后的历史记录
        this.history = this.history.slice(0, this.historyStep + 1);
        
        // 添加新的历史记录
        const historyEntry = {
            components: JSON.parse(JSON.stringify(this.components)),
            componentIdCounter: this.componentIdCounter
        };
        
        this.history.push(historyEntry);
        this.historyStep++;
        
        // 限制历史记录数量
        if (this.history.length > 50) {
            this.history.shift();
            this.historyStep--;
        }
    }
    
    undo() {
        if (this.historyStep <= 0) return;
        
        this.historyStep--;
        const historyEntry = this.history[this.historyStep];
        
        this.loadHistoryEntry(historyEntry);
    }
    
    redo() {
        if (this.historyStep >= this.history.length - 1) return;
        
        this.historyStep++;
        const historyEntry = this.history[this.historyStep];
        
        this.loadHistoryEntry(historyEntry);
    }
    
    loadHistoryEntry(historyEntry) {
        this.components = JSON.parse(JSON.stringify(historyEntry.components));
        this.componentIdCounter = historyEntry.componentIdCounter;
        
        // 重新渲染所有组件
        this.canvas.innerHTML = '';
        this.components.forEach(component => {
            this.renderComponent(component);
        });
        
        this.deselectAll();
    }
    
    generateHtml() {
        // 生成完整的HTML文档
        const html = this.generateFullHtml();
        
        // 显示HTML模态框
        document.getElementById('htmlOutput').value = html;
        this.htmlModal.style.display = 'block';
    }
    
    generateComponentHtml(component) {
        let html = `        <div id="${component.id}" class="component-${component.type}">`;
        
        switch (component.type) {
            case 'text':
                html += component.content;
                break;
            case 'heading':
                html += `<h2>${component.content}</h2>`;
                break;
            case 'paragraph':
                html += `<p>${component.content}</p>`;
                break;
            case 'input':
                html += `<input type="text" value="${component.content}" placeholder="输入框">`;
                break;
            case 'textarea':
                html += `<textarea placeholder="多行文本框">${component.content}</textarea>`;
                break;
            case 'button':
                html += component.content;
                break;
            case 'link':
                html += `<a href="${component.content.url}" target="${component.content.target}">${component.content.text}</a>`;
                break;
            case 'image':
                html += `<img src="${component.content}" alt="图片">`;
                break;
            case 'video':
                html += `<video src="${component.content.src}" poster="${component.content.poster}" controls="${component.content.controls ? 'controls' : ''}" style="width: ${component.content.width}; height: ${component.content.height};">您的浏览器不支持视频标签。</video>`;
                break;
            case 'audio':
                html += `<audio src="${component.content.src}" controls="${component.content.controls ? 'controls' : ''}">您的浏览器不支持音频标签。</audio>`;
                break;
            case 'container':
                html += component.content;
                break;
            case 'grid':
                html += '<div class="grid-container" style="display: grid; grid-template-columns: repeat(' + component.content.columns + ', 1fr); gap: 10px;">';
                component.content.items.forEach(item => {
                    html += `<div style="padding: 10px; border: 1px solid #ddd;">${item.content}</div>`;
                });
                html += '</div>';
                break;
            case 'flex':
                html += '<div class="flex-container" style="display: flex; flex-direction: ' + component.content.direction + '; justify-content: ' + component.content.justify + ';">';
                component.content.items.forEach(item => {
                    html += `<div style="flex: ${item.flex}; padding: 10px; border: 1px solid #ddd;">${item.content}</div>`;
                });
                html += '</div>';
                break;
            case 'list':
                if (component.content.type === 'ol') {
                    html += '<ol>';
                } else {
                    html += '<ul>';
                }
                component.content.items.forEach(item => {
                    html += `<li>${item}</li>`;
                });
                html += component.content.type === 'ol' ? '</ol>' : '</ul>';
                break;
            case 'table':
                html += '<table style="border-collapse: collapse; width: 100%;">';
                // 表头
                html += '<thead><tr>';
                component.content.headers.forEach(header => {
                    html += `<th style="border: 1px solid #ddd; padding: 8px;">${header}</th>`;
                });
                html += '</tr></thead>';
                // 表格内容
                html += '<tbody>';
                component.content.rows.forEach(row => {
                    html += '<tr>';
                    row.forEach(cell => {
                        html += `<td style="border: 1px solid #ddd; padding: 8px;">${cell}</td>`;
                    });
                    html += '</tr>';
                });
                html += '</tbody></table>';
                break;
            case 'form':
                html += '<form>';
                component.content.fields.forEach(field => {
                    html += `<div style="margin-bottom: 10px;">`;
                    html += `<label style="display: block; margin-bottom: 5px;">${field.label}</label>`;
                    if (field.type === 'textarea') {
                        html += `<textarea name="${field.name}" placeholder="${field.placeholder}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"></textarea>`;
                    } else if (field.type === 'select') {
                        html += `<select name="${field.name}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">`;
                        field.options.forEach(option => {
                            html += `<option value="${option.value}">${option.text}</option>`;
                        });
                        html += '</select>';
                    } else {
                        html += `<input type="${field.type}" name="${field.name}" placeholder="${field.placeholder}" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">`;
                    }
                    html += '</div>';
                });
                html += '</form>';
                break;
            case 'navigation':
                html += component.content.orientation === 'vertical' ? '<ul style="list-style-type: none; padding: 0;">' : '<ul style="list-style-type: none; padding: 0; display: flex;">';
                component.content.items.forEach(item => {
                    html += `<li style="margin: ${component.content.orientation === 'vertical' ? '0 0 10px 0' : '0 10px 0 0'};"><a href="${item.url}">${item.text}</a></li>`;
                });
                html += '</ul>';
                break;
            case 'tabs':
                html += '<div class="tabs-container">';
                // 选项卡标题
                html += '<div class="tab-headers" style="display: flex; border-bottom: 1px solid #ddd;">';
                component.content.tabs.forEach((tab, index) => {
                    html += `<div class="tab-header" style="padding: 10px 15px; cursor: pointer; ${index === 0 ? 'border-bottom: 2px solid #007bff;' : ''}">${tab.title}</div>`;
                });
                html += '</div>';
                // 选项卡内容
                html += '<div class="tab-contents">';
                component.content.tabs.forEach((tab, index) => {
                    html += `<div class="tab-content" style="padding: 15px; ${index !== 0 ? 'display: none;' : ''}">${tab.content}</div>`;
                });
                html += '</div>';
                html += '</div>';
                break;
            case 'accordion':
                html += '<div class="accordion-container">';
                component.content.items.forEach((item, index) => {
                    html += `<div class="accordion-item" style="border: 1px solid #ddd; margin-bottom: 5px;">`;
                    html += `<div class="accordion-header" style="padding: 10px; background-color: #f5f5f5; cursor: pointer;">${item.title}</div>`;
                    html += `<div class="accordion-content" style="padding: 10px; ${!item.expanded ? 'display: none;' : ''}">${item.content}</div>`;
                    html += '</div>';
                });
                html += '</div>';
                break;
            case 'modal':
                html += `<button class="modal-trigger" style="padding: 8px 16px; background-color: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">${component.content.trigger}</button>`;
                html += '<div class="modal-overlay" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); display: none; justify-content: center; align-items: center;">';
                html += '<div class="modal-content" style="background-color: white; padding: 20px; border-radius: 4px; max-width: 500px; width: 90%;">';
                html += `<div class="modal-header" style="margin-bottom: 15px;">${component.content.title}</div>`;
                html += `<div class="modal-body" style="margin-bottom: 15px;">${component.content.content}</div>`;
                html += `<div class="modal-footer">${component.content.footer}</div>`;
                html += '</div></div>';
                break;
            case 'alert':
                const alertColors = {
                    info: '#d1ecf1',
                    success: '#d4edda',
                    warning: '#fff3cd',
                    danger: '#f8d7da'
                };
                html += `<div class="alert" style="padding: 15px; margin-bottom: 15px; border-radius: 4px; background-color: ${alertColors[component.content.type] || alertColors.info}; color: #155724;">${component.content.content}</div>`;
                break;
            case 'badge':
                const badgeColors = {
                    primary: '#007bff',
                    secondary: '#6c757d',
                    success: '#28a745',
                    danger: '#dc3545',
                    warning: '#ffc107',
                    info: '#17a2b8'
                };
                html += `<span class="badge" style="display: inline-block; padding: 5px 10px; font-size: 12px; border-radius: 10px; color: white; background-color: ${badgeColors[component.content.type] || badgeColors.primary};">${component.content.text}</span>`;
                break;
            case 'card':
                html += '<div class="card" style="border: 1px solid #ddd; border-radius: 4px; overflow: hidden;">';
                html += `<div class="card-header" style="padding: 15px; background-color: #f8f9fa; border-bottom: 1px solid #ddd;">${component.content.header}</div>`;
                html += `<div class="card-body" style="padding: 15px;">${component.content.body}</div>`;
                html += `<div class="card-footer" style="padding: 15px; background-color: #f8f9fa; border-top: 1px solid #ddd;">${component.content.footer}</div>`;
                html += '</div>';
                break;
            case 'progress':
                html += '<div class="progress-container" style="width: 100%; height: 20px; background-color: #f0f0f0; border-radius: 10px; overflow: hidden;">';
                html += `<div class="progress-bar" style="width: ${component.content.value}%; height: 100%; background-color: #007bff;"></div>`;
                if (component.content.showText) {
                    html += `<span style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px;">${component.content.value}%</span>`;
                }
                html += '</div>';
                break;
            case 'spinner':
                if (component.content.type === 'border') {
                    html += '<div class="spinner-border" style="display: inline-block; width: 20px; height: 20px; border: 3px solid rgba(0,0,0,0.1); border-radius: 50%; border-top-color: #007bff; animation: spin 1s ease-in-out infinite;"></div>';
                } else {
                    html += '<div class="spinner-grow" style="display: inline-block; width: 20px; height: 20px; background-color: #007bff; border-radius: 50%; animation: spin 1s ease-in-out infinite;"></div>';
                }
                break;
            case 'checkbox':
                html += `<input type="checkbox" id="${component.content.id}" ${component.content.checked ? 'checked' : ''}> <label for="${component.content.id}">${component.content.label}</label>`;
                break;
            case 'radio':
                component.content.options.forEach(option => {
                    html += `<input type="radio" id="${option.id}" name="${component.content.name}" ${option.checked ? 'checked' : ''}> <label for="${option.id}">${option.label}</label><br>`;
                });
                break;
            case 'select':
                html += '<select>';
                component.content.options.forEach(option => {
                    html += `<option value="${option.value}" ${option.selected ? 'selected' : ''}>${option.text}</option>`;
                });
                html += '</select>';
                break;
        }
        
        html += `</div>\n`;
        return html;
    }
    
    copyHtml() {
        const htmlOutput = document.getElementById('htmlOutput');
        htmlOutput.select();
        document.execCommand('copy');
        
        alert('HTML代码已复制到剪贴板');
    }
    
    preview() {
        // 创建完整的HTML文档
        const html = this.generateFullHtml();
        
        // 在新标签页中打开about:blank并写入内容
        const newWindow = window.open('about:blank', '_blank');
        newWindow.document.open();
        newWindow.document.write(html);
        newWindow.document.close();
        newWindow.document.title = 'EasyMake 预览';
    }
    
    generateFullHtml() {
        // 获取事件管理器实例
        const eventManager = window.eventManager;
        
        let html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EasyMake 预览</title>
    <style>
        body {
            margin: 0;
            padding: 20px;
            font-family: Arial, sans-serif;
        }
        
        .container {
            position: relative;
            width: 100%;
            height: 100%;
        }
        
        /* 组件样式 */`;
        
        // 添加组件样式
        this.components.forEach(component => {
            const selector = `#${component.id}`;
            const styles = component.styles;
            
            html += `
        ${selector} {
            position: absolute;
            left: ${component.x}px;
            top: ${component.y}px;
            width: ${component.width}px;
            min-height: ${component.height}px;
            font-size: ${styles.fontSize};
            font-family: ${styles.fontFamily};
            color: ${styles.color};
            background-color: ${styles.backgroundColor};
            border-width: ${styles.borderWidth};
            border-style: ${styles.borderStyle};
            border-color: ${styles.borderColor};
            border-radius: ${styles.borderRadius};
            padding: ${styles.padding};
            margin: ${styles.margin};
            text-align: ${styles.textAlign};
            z-index: ${styles.zIndex};
        }`;
        });
        
                // 添加通用CSS样式
        html += `
        
        /* 动画 */
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    </style>
</head>
<body>
    <div class="container">`;
        
        // 添加组件HTML
        this.components.forEach(component => {
            html += this.generateComponentHtml(component);
        });
        
        html += `
    </div>`;
        
        // 添加事件处理代码
        if (eventManager && Object.keys(eventManager.events).length > 0) {
            html += `
<script>
// 自动生成的事件处理代码
const easymakeEvents = {`;
            
            for (const [componentId, eventCode] of Object.entries(eventManager.events)) {
                if (!eventCode) continue;
                
                const component = this.components.find(c => c.id === componentId);
                const componentName = eventManager.getComponentName(component.type);
                const componentNumber = eventManager.getComponentNumber(componentId);
                
                html += `
  // ${componentName}-${componentNumber}
  ${componentId}: function(event) {
    ${eventManager.processEventCode(eventCode, componentId)}
  },`;
            }
            
            html += `
};

// 为所有组件添加事件监听器
function initEasymakeEvents() {
`;
            
            for (const componentId of Object.keys(eventManager.events)) {
                html += `  const element_${componentId} = document.getElementById('${componentId}');
  if (element_${componentId}) {
    element_${componentId}.addEventListener('click', function(e) { easymakeEvents.${componentId}(e); });
`;
                
                // 为表单元素添加change事件
                const component = this.components.find(c => c.id === componentId);
                if (component && ['input', 'textarea', 'select', 'checkbox', 'radio'].includes(component.type)) {
                    html += `    element_${componentId}.addEventListener('change', function(e) { easymakeEvents.${componentId}(e); });
`;
                }
                
                html += `  }
`;
            }
            
            html += `}

// 页面加载完成后初始化事件
document.addEventListener("DOMContentLoaded", function() {
  initEasymakeEvents();
});
</script>`;
        }
        
        // 添加组件初始化脚本
        if (!html.includes('</script>')) {
            html += `<script>
// 初始化组件功能
document.addEventListener("DOMContentLoaded", function() {
  // 初始化选项卡
  document.querySelectorAll('.tabs-container').forEach(container => {
    const headers = container.querySelectorAll('.tab-header');
    const contents = container.querySelectorAll('.tab-content');
    
    headers.forEach((header, index) => {
      header.addEventListener('click', () => {
        // 重置所有选项卡
        headers.forEach(h => h.style.borderBottom = 'none');
        contents.forEach(c => c.style.display = 'none');
        
        // 激活当前选项卡
        header.style.borderBottom = '2px solid #007bff';
        contents[index].style.display = 'block';
      });
    });
  });
  
  // 初始化手风琴
  document.querySelectorAll('.accordion-container').forEach(container => {
    const headers = container.querySelectorAll('.accordion-header');
    const contents = container.querySelectorAll('.accordion-content');
    
    headers.forEach((header, index) => {
      header.addEventListener('click', () => {
        contents[index].style.display = contents[index].style.display === 'none' ? 'block' : 'none';
      });
    });
  });
  
  // 初始化模态框
  document.querySelectorAll('.modal-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const overlay = trigger.nextElementSibling;
      overlay.style.display = 'flex';
    });
  });
  
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.style.display = 'none';
      }
    });
  });
  
  // 初始化模态框关闭按钮
  document.querySelectorAll('.modal-close').forEach(button => {
    button.addEventListener('click', () => {
      button.closest('.modal-overlay').style.display = 'none';
    });
  });
  
  // 初始化进度条
  document.querySelectorAll('.progress-container').forEach(container => {
    const progressText = container.querySelector('span');
    const progressBar = container.querySelector('.progress-bar');
    
    if (progressText && progressBar) {
      const value = progressBar.style.width;
      progressText.textContent = value;
    }
  });
  
  // 初始化事件管理器事件
  initEasymakeEvents();
});
</script>`;
        }
        
        html += `
</body>
</html>`;
        
        return html;
    }
    
    generateComponentHtmlString() {
        let html = '';
        
        this.components.forEach(component => {
            html += this.generateComponentHtml(component);
        });
        
        return html;
    }
}

// 初始化编辑器（在HTML中处理）