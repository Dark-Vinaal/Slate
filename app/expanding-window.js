(function () {
  window.initExpandingWindow = function initExpandingWindow({
    onSave,
    onDelete,
  } = {}) {
    const modal = document.querySelector("#note-modal");
    const titleEl = document.querySelector("#gc-title");
    const input = document.querySelector("#gc-input");
    const mirrorText = document.querySelector("#gc-mirror-text");
    const caret = document.querySelector("#gc-caret");
    const saveBtn = document.querySelector("#gc-save");
    const deleteBtn = document.querySelector("#gc-delete");

    if (
      !modal ||
      !titleEl ||
      !input ||
      !mirrorText ||
      !caret ||
      !saveBtn ||
      !deleteBtn
    ) {
      return null;
    }

    const noteSend = window.initFoldSend?.(saveBtn, {
      label: "Add",
      pendingLabel: "Saving",
      successLabel: "Saved",
      resetDelay: 600,
    });

    let activeId = null;
    let closeTimer = null;

    function syncCaret() {
      const pos = input.selectionStart ?? input.value.length;
      mirrorText.textContent = input.value.slice(0, pos);
      caret.classList.toggle("is-hidden", document.activeElement !== input);
    }

    function open(task) {
      if (!task) return;
      clearTimeout(closeTimer);
      activeId = task.id;
      titleEl.textContent = task.text;
      input.value = task.note || "";
      modal.hidden = false;

      requestAnimationFrame(() => {
        input.focus();
        const end = input.value.length;
        input.setSelectionRange(end, end);
        syncCaret();
      });
    }

    function close() {
      clearTimeout(closeTimer);
      modal.hidden = true;
      activeId = null;
    }

    function save() {
      if (!activeId) return;
      onSave?.(activeId, input.value.trim());
      if (noteSend) {
        noteSend.trigger();
        closeTimer = setTimeout(close, 1100);
      } else {
        close();
      }
    }

    function remove() {
      if (!activeId) return;
      const id = activeId;
      close();
      onDelete?.(id);
    }

    input.addEventListener("input", syncCaret);
    input.addEventListener("click", syncCaret);
    input.addEventListener("keyup", syncCaret);
    input.addEventListener("focus", syncCaret);
    input.addEventListener("blur", syncCaret);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        save();
      }
    });

    saveBtn.addEventListener("click", save);
    deleteBtn.addEventListener("click", remove);

    modal.addEventListener("click", (event) => {
      if (event.target === modal) close();
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) close();
    });

    return { open, close };
  };
})();
