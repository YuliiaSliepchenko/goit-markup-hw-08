(() => {
  const refs = {
    openModalBtns: document.querySelectorAll("[data-modal-open]"), // Selects ALL elements
    closeModalBtn: document.querySelector("[data-modal-close]"),
    modal: document.querySelector("[data-modal]"),
  };

  const comment = refs.modal?.querySelector("#user_text");
  let planLine = "";

  refs.openModalBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (comment && (planLine || btn.dataset.lessonPlan)) {
        const message = comment.value.startsWith(planLine)
          ? comment.value.slice(planLine.length)
          : comment.value;
        const { lessonPlan, lessonPackage } = btn.dataset;
        const packageLabel = lessonPackage ? `, пакет на ${lessonPackage}` : "";
        planLine = lessonPlan ? `Тариф: ${lessonPlan}${packageLabel}\n` : "";
        comment.value = planLine + message;
      }
      toggleModal();
    });
  });

  refs.closeModalBtn.addEventListener("click", toggleModal);

  function toggleModal() {
    refs.modal.classList.toggle("is-hidden");
  }
})();
