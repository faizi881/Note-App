// VIP Note App - JavaScript
class VIPNoteApp {
    constructor() {
        this.notes = JSON.parse(localStorage.getItem('vipNotes')) || [];
        this.currentNote = null;
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.autoSaveTimeout = null;
        
        this.initializeElements();
        this.bindEvents();
        this.loadNotes();
        this.createSampleNotes();
    }

    initializeElements() {
        // Main elements
        this.newNoteBtn = document.getElementById('newNoteBtn');
        this.searchBtn = document.getElementById('searchBtn');
        this.searchContainer = document.getElementById('searchContainer');
        this.searchInput = document.getElementById('searchInput');
        this.searchClose = document.getElementById('searchClose');
        this.notesList = document.getElementById('notesList');
        this.noteEditor = document.getElementById('noteEditor');
        this.noteTitle = document.getElementById('noteTitle');
        this.noteContent = document.getElementById('noteContent');
        this.editorPlaceholder = document.getElementById('editorPlaceholder');
        this.favoriteBtn = document.getElementById('favoriteBtn');
        this.deleteBtn = document.getElementById('deleteBtn');
        this.shareBtn = document.getElementById('shareBtn');
        this.wordCount = document.getElementById('wordCount');
        this.charCount = document.getElementById('charCount');
        this.saveStatus = document.getElementById('saveStatus');
        this.toastContainer = document.getElementById('toastContainer');
        this.shareModal = document.getElementById('shareModal');
        this.shareModalClose = document.getElementById('shareModalClose');
        
        // Filter buttons
        this.filterButtons = document.querySelectorAll('.filter-btn');
        
        // Toolbar buttons
        this.toolbarButtons = document.querySelectorAll('.toolbar-btn');
        this.textColorPicker = document.getElementById('textColor');
        this.bgColorPicker = document.getElementById('bgColor');
        
        // Share modal buttons
        this.copyLinkBtn = document.getElementById('copyLink');
        this.exportNoteBtn = document.getElementById('exportNote');
        this.printNoteBtn = document.getElementById('printNote');
    }

    bindEvents() {
        // Note management
        this.newNoteBtn.addEventListener('click', () => this.createNewNote());
        this.noteTitle.addEventListener('input', () => this.handleNoteChange());
        this.noteContent.addEventListener('input', () => this.handleNoteChange());
        this.favoriteBtn.addEventListener('click', () => this.toggleFavorite());
        this.deleteBtn.addEventListener('click', () => this.deleteCurrentNote());
        this.shareBtn.addEventListener('click', () => this.openShareModal());

        // Search functionality
        this.searchBtn.addEventListener('click', () => this.toggleSearch());
        this.searchClose.addEventListener('click', () => this.toggleSearch());
        this.searchInput.addEventListener('input', (e) => this.handleSearch(e.target.value));

        // Filter functionality
        this.filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        // Toolbar functionality
        this.toolbarButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.executeCommand(e.target.dataset.command));
        });

        this.textColorPicker.addEventListener('change', (e) => this.changeTextColor(e.target.value));
        this.bgColorPicker.addEventListener('change', (e) => this.changeBackgroundColor(e.target.value));

        // Share modal
        this.shareModalClose.addEventListener('click', () => this.closeShareModal());
        this.copyLinkBtn.addEventListener('click', () => this.copyNoteLink());
        this.exportNoteBtn.addEventListener('click', () => this.exportNoteAsPDF());
        this.printNoteBtn.addEventListener('click', () => this.printNote());

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));

        // Auto-save
        setInterval(() => this.autoSave(), 30000); // Auto-save every 30 seconds
    }

    createSampleNotes() {
        if (this.notes.length === 0) {
            const sampleNotes = [
                {
                    id: this.generateId(),
                    title: 'Welcome to VIP Notes! 👑',
                    content: '<p>Welcome to your premium note-taking experience! This is your first VIP note.</p><p><strong>Features you can try:</strong></p><ul><li>Create new notes with the "New Note" button</li><li>Format text using the toolbar</li><li>Add notes to favorites</li><li>Search through your notes</li><li>Filter notes by category</li><li>Share your notes</li></ul><p>Your notes are automatically saved to your browser\'s local storage.</p>',
                    favorite: true,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: this.generateId(),
                    title: 'Meeting Notes - Project Discussion',
                    content: '<p><strong>Meeting Date:</strong> Today</p><p><strong>Attendees:</strong> Team members</p><p><strong>Agenda:</strong></p><ol><li>Project timeline review</li><li>Resource allocation</li><li>Next steps</li></ol><p><strong>Action Items:</strong></p><ul><li>Complete design mockups by Friday</li><li>Schedule client meeting</li><li>Update project documentation</li></ul>',
                    favorite: false,
                    createdAt: new Date(Date.now() - 86400000).toISOString(),
                    updatedAt: new Date(Date.now() - 86400000).toISOString()
                }
            ];
            
            this.notes = sampleNotes;
            this.saveNotes();
            this.renderNotes();
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    createNewNote() {
        const newNote = {
            id: this.generateId(),
            title: '',
            content: '',
            favorite: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.notes.unshift(newNote);
        this.saveNotes();
        this.renderNotes();
        this.selectNote(newNote.id);
        this.showToast('New note created!', 'success');
    }

    selectNote(noteId) {
        this.currentNote = this.notes.find(note => note.id === noteId);
        
        if (this.currentNote) {
            this.noteTitle.value = this.currentNote.title;
            this.noteContent.innerHTML = this.currentNote.content;
            this.updateFavoriteButton();
            this.updateWordCount();
            this.hidePlaceholder();
            this.updateActiveNoteInList(noteId);
        }
    }

    handleNoteChange() {
        if (!this.currentNote) return;

        this.currentNote.title = this.noteTitle.value;
        this.currentNote.content = this.noteContent.innerHTML;
        this.currentNote.updatedAt = new Date().toISOString();

        this.updateWordCount();
        this.updateSaveStatus('Saving...');
        
        // Clear existing timeout
        if (this.autoSaveTimeout) {
            clearTimeout(this.autoSaveTimeout);
        }

        // Set new timeout for auto-save
        this.autoSaveTimeout = setTimeout(() => {
            this.saveNotes();
            this.updateSaveStatus('All changes saved');
            this.showToast('Note saved automatically', 'success');
        }, 1000);
    }

    toggleFavorite() {
        if (!this.currentNote) return;

        this.currentNote.favorite = !this.currentNote.favorite;
        this.updateFavoriteButton();
        this.saveNotes();
        this.renderNotes();
        
        const message = this.currentNote.favorite ? 'Added to favorites' : 'Removed from favorites';
        this.showToast(message, 'success');
    }

    updateFavoriteButton() {
        if (this.currentNote && this.currentNote.favorite) {
            this.favoriteBtn.innerHTML = '<i class="fas fa-heart"></i>';
            this.favoriteBtn.style.color = '#ffd700';
        } else {
            this.favoriteBtn.innerHTML = '<i class="far fa-heart"></i>';
            this.favoriteBtn.style.color = '#666';
        }
    }

    deleteCurrentNote() {
        if (!this.currentNote) return;

        if (confirm('Are you sure you want to delete this note? This action cannot be undone.')) {
            const index = this.notes.findIndex(note => note.id === this.currentNote.id);
            if (index > -1) {
                this.notes.splice(index, 1);
                this.saveNotes();
                this.renderNotes();
                this.clearEditor();
                this.showToast('Note deleted', 'success');
            }
        }
    }

    clearEditor() {
        this.currentNote = null;
        this.noteTitle.value = '';
        this.noteContent.innerHTML = '';
        this.showPlaceholder();
        this.updateWordCount();
        this.updateSaveStatus('All changes saved');
        this.updateFavoriteButton();
        this.clearActiveNoteInList();
    }

    showPlaceholder() {
        this.editorPlaceholder.style.display = 'block';
        this.noteContent.style.display = 'none';
    }

    hidePlaceholder() {
        this.editorPlaceholder.style.display = 'none';
        this.noteContent.style.display = 'block';
    }

    toggleSearch() {
        this.searchContainer.classList.toggle('active');
        if (this.searchContainer.classList.contains('active')) {
            this.searchInput.focus();
        } else {
            this.searchInput.value = '';
            this.handleSearch('');
        }
    }

    handleSearch(query) {
        this.searchQuery = query.toLowerCase();
        this.renderNotes();
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        this.filterButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            }
        });
        
        this.renderNotes();
    }

    renderNotes() {
        let filteredNotes = this.notes;

        // Apply search filter
        if (this.searchQuery) {
            filteredNotes = filteredNotes.filter(note => 
                note.title.toLowerCase().includes(this.searchQuery) ||
                note.content.toLowerCase().includes(this.searchQuery)
            );
        }

        // Apply category filter
        switch (this.currentFilter) {
            case 'favorite':
                filteredNotes = filteredNotes.filter(note => note.favorite);
                break;
            case 'recent':
                const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                filteredNotes = filteredNotes.filter(note => 
                    new Date(note.updatedAt) > oneWeekAgo
                );
                break;
        }

        this.notesList.innerHTML = '';

        if (filteredNotes.length === 0) {
            this.notesList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <p>No notes found</p>
                </div>
            `;
            return;
        }

        filteredNotes.forEach(note => {
            const noteElement = this.createNoteElement(note);
            this.notesList.appendChild(noteElement);
        });
    }

    createNoteElement(note) {
        const noteDiv = document.createElement('div');
        noteDiv.className = 'note-item';
        noteDiv.dataset.noteId = note.id;
        
        if (this.currentNote && this.currentNote.id === note.id) {
            noteDiv.classList.add('active');
        }

        const title = note.title || 'Untitled Note';
        const content = this.stripHtml(note.content) || 'No content';
        const date = new Date(note.updatedAt).toLocaleDateString();
        const time = new Date(note.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        noteDiv.innerHTML = `
            <h4>${title}</h4>
            <p>${content.substring(0, 100)}${content.length > 100 ? '...' : ''}</p>
            <div class="note-meta">
                <span>${date} at ${time}</span>
                ${note.favorite ? '<i class="fas fa-star favorite-icon"></i>' : ''}
            </div>
        `;

        noteDiv.addEventListener('click', () => this.selectNote(note.id));
        return noteDiv;
    }

    stripHtml(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        return tmp.textContent || tmp.innerText || '';
    }

    updateActiveNoteInList(noteId) {
        document.querySelectorAll('.note-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const activeItem = document.querySelector(`[data-note-id="${noteId}"]`);
        if (activeItem) {
            activeItem.classList.add('active');
        }
    }

    clearActiveNoteInList() {
        document.querySelectorAll('.note-item').forEach(item => {
            item.classList.remove('active');
        });
    }

    executeCommand(command) {
        document.execCommand(command, false, null);
        this.noteContent.focus();
    }

    changeTextColor(color) {
        document.execCommand('foreColor', false, color);
        this.noteContent.focus();
    }

    changeBackgroundColor(color) {
        document.execCommand('hiliteColor', false, color);
        this.noteContent.focus();
    }

    updateWordCount() {
        const text = this.stripHtml(this.noteContent.innerHTML);
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const chars = text.length;
        
        this.wordCount.textContent = `${words} words`;
        this.charCount.textContent = `${chars} characters`;
    }

    updateSaveStatus(status) {
        this.saveStatus.textContent = status;
    }

    openShareModal() {
        if (!this.currentNote) {
            this.showToast('No note selected to share', 'warning');
            return;
        }
        this.shareModal.classList.add('active');
    }

    closeShareModal() {
        this.shareModal.classList.remove('active');
    }

    copyNoteLink() {
        if (!this.currentNote) return;
        
        const noteData = {
            title: this.currentNote.title,
            content: this.currentNote.content
        };
        
        const url = `${window.location.origin}${window.location.pathname}?note=${encodeURIComponent(JSON.stringify(noteData))}`;
        
        navigator.clipboard.writeText(url).then(() => {
            this.showToast('Note link copied to clipboard!', 'success');
            this.closeShareModal();
        }).catch(() => {
            this.showToast('Failed to copy link', 'error');
        });
    }

    exportNoteAsPDF() {
        if (!this.currentNote) return;
        
        this.showToast('PDF export feature coming soon!', 'warning');
        this.closeShareModal();
    }

    printNote() {
        if (!this.currentNote) return;
        
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>${this.currentNote.title || 'Untitled Note'}</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 40px; }
                        h1 { color: #333; }
                        .content { line-height: 1.6; }
                    </style>
                </head>
                <body>
                    <h1>${this.currentNote.title || 'Untitled Note'}</h1>
                    <div class="content">${this.currentNote.content}</div>
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
        this.closeShareModal();
    }

    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + N: New note
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            this.createNewNote();
        }
        
        // Ctrl/Cmd + S: Save note
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            this.saveNotes();
            this.showToast('Note saved!', 'success');
        }
        
        // Ctrl/Cmd + F: Search
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            this.toggleSearch();
        }
        
        // Escape: Close search or modal
        if (e.key === 'Escape') {
            if (this.searchContainer.classList.contains('active')) {
                this.toggleSearch();
            }
            if (this.shareModal.classList.contains('active')) {
                this.closeShareModal();
            }
        }
    }

    autoSave() {
        if (this.currentNote && (this.currentNote.title || this.currentNote.content)) {
            this.saveNotes();
        }
    }

    saveNotes() {
        localStorage.setItem('vipNotes', JSON.stringify(this.notes));
    }

    loadNotes() {
        this.renderNotes();
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        this.toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new VIPNoteApp();
});

// Add slideOut animation to CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .empty-state {
        text-align: center;
        padding: 2rem;
        color: #999;
    }
    
    .empty-state i {
        font-size: 3rem;
        margin-bottom: 1rem;
        opacity: 0.5;
    }
`;
document.head.appendChild(style); 