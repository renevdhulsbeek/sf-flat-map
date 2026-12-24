// The sheets' close button (Figma "Close" 3699:114091): a 40px frosted circle, white at 8%,
// with a navy xmark (SF Compact Medium 16pt). Every sheet puts closeButtonStyles in its shadow styles and the button in its markup:
//   <button class="close" type="button" aria-label="Close">${xmark}</button>
// and places it itself (in a title row, or absolutely in a corner).

export const closeButtonStyles = `
  .close {
    all: unset;
    box-sizing: border-box;
    width: 40px; height: 40px;
    flex: none;
    display: grid; place-items: center;
    border-radius: var(--radius-xx-large);
    background: rgba(255, 255, 255, 0.08);                /* no token: white at 8% */
    border: 1px solid rgba(255, 255, 255, 0.4);
    box-shadow: 0 2px 8px 0 var(--elevation-2-2-color);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: var(--content-base-primary);                   /* navy #032d60 */
    cursor: pointer;
  }
  .close svg { width: 13px; height: 13px; stroke-width: 2.1; }   /* SF xmark, Medium 16pt: 12px across, 2px thick */
  .close:active { transform: scale(0.97); }
  .close:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
`;
