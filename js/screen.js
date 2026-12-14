// The game always plays in landscape. A phone held upright gets the whole page turned on its side (body.turned in
// style.css), so everything that measures the screen or a finger asks here for the game's own frame.
const phone = matchMedia('(pointer: coarse)');

export const turned = () => phone.matches && innerHeight > innerWidth;

export const viewSize = () => (turned() ? { width: innerHeight, height: innerWidth } : { width: innerWidth, height: innerHeight });

// How far across the game picture a pointer is, 0 (left edge) to 1 (right edge).
export const across = (event) => (turned() ? event.clientY / innerHeight : event.clientX / innerWidth);

// A pointer's movement since its last event, in game pixels.
export const dragOf = (event) => (turned() ? { x: event.movementY, y: -event.movementX } : { x: event.movementX, y: event.movementY });

// Sizes the page for the frame and sets the layout classes: wide (landscape picture) and compact (short picture).
export function fitPage() {
  const { width, height } = viewSize(), { body } = document, side = turned();
  body.classList.toggle('turned', side);
  body.classList.toggle('wide', width > height);
  body.classList.toggle('compact', height <= 520);
  body.style.width = side ? `${width}px` : '';
  body.style.height = side ? `${height}px` : '';
}
