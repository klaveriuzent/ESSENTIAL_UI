/*
 * Icon shapes used inside the components: [tag, attributes] pairs on a 24x24 grid, stroke-based
 * (fill none, stroke currentColor, stroke-width 2, round caps and joins). Each framework layer turns
 * them into its own icon component; apps can draw them anywhere with the same SVG attributes.
 * The notes below (from the React layer) still apply:
 * Same props as before: size (24), color (currentColor), strokeWidth (2), className, and any SVG
 * attribute. Without aria-label / title / children the icon is hidden from screen readers.
 * Apps import them from '@/components' with an Icon suffix (CheckIcon, SearchIcon, ...) and may also use
 * any other icon set for their own icons, e.g. icon={<Bell />}.
 *
 * To add one: add an `export const Name = icon('Name', [...shapes])` line (24x24 viewBox, stroke-based
 * shapes) and an alias in the export list at the bottom, both in alphabetical order. Shapes so far come from
 * v1.95.0 of the set below; a few keep their older, better known name (TriangleAlert, History, ...).
 *
 * Shapes from Lucide, used under its license:
 * ISC License
 *
 * Copyright (c) 2026 Lucide Icons and Contributors
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 *
 * ---
 *
 * The following Lucide icons are derived from the Feather project:
 *
 * airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out
 *
 * The MIT License (MIT) (for the icons listed above)
 *
 * Copyright (c) 2013-present Cole Bemis
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

export const Activity = [['path',{d:'M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2'}]];
export const AlarmClock = [['circle',{cx:'12',cy:'13',r:'8'}],['path',{d:'M12 9v4l2 2'}],['path',{d:'M5 3 2 6'}],['path',{d:'m22 6-3-3'}],['path',{d:'M6.38 18.7 4 21'}],['path',{d:'M17.64 18.67 20 21'}]];
export const Archive = [['rect',{width:'20',height:'5',x:'2',y:'3',rx:'1'}],['path',{d:'M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8'}],['path',{d:'M10 12h4'}]];
export const ArrowDown = [['path',{d:'M12 5v14'}],['path',{d:'m19 12-7 7-7-7'}]];
export const ArrowDownRight = [['path',{d:'m7 7 10 10'}],['path',{d:'M17 7v10H7'}]];
export const ArrowLeft = [['path',{d:'m12 19-7-7 7-7'}],['path',{d:'M19 12H5'}]];
export const ArrowLeftRight = [['path',{d:'M8 3 4 7l4 4'}],['path',{d:'M4 7h16'}],['path',{d:'m16 21 4-4-4-4'}],['path',{d:'M20 17H4'}]];
export const ArrowRight = [['path',{d:'M5 12h14'}],['path',{d:'m12 5 7 7-7 7'}]];
export const ArrowRightLeft = [['path',{d:'m16 3 4 4-4 4'}],['path',{d:'M20 7H4'}],['path',{d:'m8 21-4-4 4-4'}],['path',{d:'M4 17h16'}]];
export const ArrowUp = [['path',{d:'m5 12 7-7 7 7'}],['path',{d:'M12 19V5'}]];
export const ArrowUpDown = [['path',{d:'m21 16-4 4-4-4'}],['path',{d:'M17 20V4'}],['path',{d:'m3 8 4-4 4 4'}],['path',{d:'M7 4v16'}]];
export const ArrowUpRight = [['path',{d:'M7 7h10v10'}],['path',{d:'M7 17 17 7'}]];
export const AtSign = [['circle',{cx:'12',cy:'12',r:'4'}],['path',{d:'M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8'}]];
export const BadgeCheck = [['path',{d:'M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76'}],['path',{d:'m16 9-5.5 5.5L8 12'}]];
export const Ban = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M4.929 4.929 19.07 19.071'}]];
export const Banknote = [['rect',{width:'20',height:'12',x:'2',y:'6',rx:'2'}],['circle',{cx:'12',cy:'12',r:'2'}],['path',{d:'M6 12h.01M18 12h.01'}]];
export const Bell = [['path',{d:'M10.268 21a2 2 0 0 0 3.464 0'}],['path',{d:'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326'}]];
export const BellOff = [['path',{d:'M10.268 21a2 2 0 0 0 3.464 0'}],['path',{d:'M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742'}],['path',{d:'m2 2 20 20'}],['path',{d:'M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05'}]];
export const BellRing = [['path',{d:'M10.268 21a2 2 0 0 0 3.464 0'}],['path',{d:'M22 8c0-2.3-.8-4.3-2-6'}],['path',{d:'M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326'}],['path',{d:'M4 2C2.8 3.7 2 5.7 2 8'}]];
export const Bookmark = [['path',{d:'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z'}]];
export const BookOpen = [['path',{d:'M12 5v16'}],['path',{d:'M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z'}]];
export const Bot = [['path',{d:'M12 8V4H8'}],['rect',{width:'16',height:'12',x:'4',y:'8',rx:'2'}],['path',{d:'M2 14h2'}],['path',{d:'M20 14h2'}],['path',{d:'M15 13v2'}],['path',{d:'M9 13v2'}]];
export const Box = [['path',{d:'M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z'}],['path',{d:'m3.3 7 8.7 5 8.7-5'}],['path',{d:'M12 22V12'}]];
export const Boxes = [['path',{d:'M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z'}],['path',{d:'m7 16.5-4.74-2.85'}],['path',{d:'m7 16.5 5-3'}],['path',{d:'M7 16.5v5.17'}],['path',{d:'M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z'}],['path',{d:'m17 16.5-5-3'}],['path',{d:'m17 16.5 4.74-2.85'}],['path',{d:'M17 16.5v5.17'}],['path',{d:'M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z'}],['path',{d:'M12 8 7.26 5.15'}],['path',{d:'m12 8 4.74-2.85'}],['path',{d:'M12 13.5V8'}]];
export const Briefcase = [['path',{d:'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16'}],['rect',{width:'20',height:'14',x:'2',y:'6',rx:'2'}]];
export const Building = [['path',{d:'M12 10h.01'}],['path',{d:'M12 14h.01'}],['path',{d:'M12 6h.01'}],['path',{d:'M16 10h.01'}],['path',{d:'M16 14h.01'}],['path',{d:'M16 6h.01'}],['path',{d:'M8 10h.01'}],['path',{d:'M8 14h.01'}],['path',{d:'M8 6h.01'}],['path',{d:'M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3'}],['rect',{x:'4',y:'2',width:'16',height:'20',rx:'2'}]];
export const Building2 = [['path',{d:'M10 12h4'}],['path',{d:'M10 8h4'}],['path',{d:'M14 21v-3a2 2 0 0 0-4 0v3'}],['path',{d:'M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2'}],['path',{d:'M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16'}]];
export const Calculator = [['rect',{width:'16',height:'20',x:'4',y:'2',rx:'2'}],['line',{x1:'8',x2:'16',y1:'6',y2:'6'}],['line',{x1:'16',x2:'16',y1:'14',y2:'18'}],['path',{d:'M16 10h.01'}],['path',{d:'M12 10h.01'}],['path',{d:'M8 10h.01'}],['path',{d:'M12 14h.01'}],['path',{d:'M8 14h.01'}],['path',{d:'M12 18h.01'}],['path',{d:'M8 18h.01'}]];
export const Calendar = [['path',{d:'M8 2v3'}],['path',{d:'M16 2v3'}],['rect',{x:'3',y:'3',width:'18',height:'18',rx:'2'}],['path',{d:'M3 9h18'}]];
export const CalendarCheck = [['path',{d:'M8 2v3'}],['path',{d:'M16 2v3'}],['rect',{x:'3',y:'3',width:'18',height:'18',rx:'2'}],['path',{d:'M3 9h18'}],['path',{d:'m9 15 2 2 4-4'}]];
export const CalendarClock = [['path',{d:'M16 2v3'}],['path',{d:'M17 15.5v1.7l1 .625'}],['path',{d:'M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935'}],['path',{d:'M3 9h9.873'}],['path',{d:'M8 2v3'}],['circle',{cx:'17',cy:'17',r:'5'}]];
export const CalendarDays = [['path',{d:'M8 2v3'}],['path',{d:'M16 2v3'}],['rect',{x:'3',y:'3',width:'18',height:'18',rx:'2'}],['path',{d:'M3 9h18'}],['path',{d:'M8 13h.01'}],['path',{d:'M12 13h.01'}],['path',{d:'M16 13h.01'}],['path',{d:'M8 17h.01'}],['path',{d:'M12 17h.01'}],['path',{d:'M16 17h.01'}]];
export const CalendarOff = [['path',{d:'M16 2v3'}],['path',{d:'m2 2 20 20'}],['path',{d:'M21 9h-5.5'}],['path',{d:'M3 9h6'}],['path',{d:'M3.586 3.586A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 1.414-.586'}],['path',{d:'M8.656 3H19a2 2 0 0 1 2 2v10.344'}]];
export const CalendarPlus = [['path',{d:'M16 18h6'}],['path',{d:'M16 2v3'}],['path',{d:'M19 15v6'}],['path',{d:'M21 11.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.3'}],['path',{d:'M3 9h18'}],['path',{d:'M8 2v3'}]];
export const CalendarRange = [['rect',{x:'3',y:'3',width:'18',height:'18',rx:'2'}],['path',{d:'M16 2v3'}],['path',{d:'M3 9h18'}],['path',{d:'M8 2v3'}],['path',{d:'M17 13h-6'}],['path',{d:'M13 17H7'}],['path',{d:'M7 13h.01'}],['path',{d:'M17 17h.01'}]];
export const CalendarX = [['path',{d:'M8 2v3'}],['path',{d:'M16 2v3'}],['rect',{x:'3',y:'3',width:'18',height:'18',rx:'2'}],['path',{d:'M3 9h18'}],['path',{d:'m14 13-4 4'}],['path',{d:'m10 13 4 4'}]];
export const Camera = [['path',{d:'M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z'}],['circle',{cx:'12',cy:'13',r:'3'}]];
export const Car = [['path',{d:'M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2'}],['circle',{cx:'7',cy:'17',r:'2'}],['path',{d:'M9 17h6'}],['circle',{cx:'17',cy:'17',r:'2'}]];
export const ChartArea = [['path',{d:'M3 3v16a2 2 0 0 0 2 2h16'}],['path',{d:'M7 11.207a.5.5 0 0 1 .146-.353l2-2a.5.5 0 0 1 .708 0l3.292 3.292a.5.5 0 0 0 .708 0l4.292-4.292a.5.5 0 0 1 .854.353V16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z'}]];
export const ChartBar = [['path',{d:'M3 3v16a2 2 0 0 0 2 2h16'}],['path',{d:'M7 16h8'}],['path',{d:'M7 11h12'}],['path',{d:'M7 6h3'}]];
export const ChartColumn = [['path',{d:'M3 3v16a2 2 0 0 0 2 2h16'}],['path',{d:'M18 17V9'}],['path',{d:'M13 17V5'}],['path',{d:'M8 17v-3'}]];
export const ChartLine = [['path',{d:'M3 3v16a2 2 0 0 0 2 2h16'}],['path',{d:'m19 9-5 5-4-4-3 3'}]];
export const ChartPie = [['path',{d:'M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z'}],['path',{d:'M21.21 15.89A10 10 0 1 1 8 2.83'}]];
export const Check = [['path',{d:'M20 6 9 17l-5-5'}]];
export const CheckCheck = [['path',{d:'M18 6 7 17l-5-5'}],['path',{d:'m22 10-7.5 7.5L13 16'}]];
export const ChevronDown = [['path',{d:'m6 9 6 6 6-6'}]];
export const ChevronLeft = [['path',{d:'m15 18-6-6 6-6'}]];
export const ChevronRight = [['path',{d:'m9 18 6-6-6-6'}]];
export const ChevronsLeft = [['path',{d:'m11 17-5-5 5-5'}],['path',{d:'m18 17-5-5 5-5'}]];
export const ChevronsRight = [['path',{d:'m6 17 5-5-5-5'}],['path',{d:'m13 17 5-5-5-5'}]];
export const ChevronsUpDown = [['path',{d:'m7 15 5 5 5-5'}],['path',{d:'m7 9 5-5 5 5'}]];
export const ChevronUp = [['path',{d:'m18 15-6-6-6 6'}]];
export const Circle = [['circle',{cx:'12',cy:'12',r:'10'}]];
export const CircleAlert = [['circle',{cx:'12',cy:'12',r:'10'}],['line',{'x1':'12','x2':'12','y1':'8','y2':'12'}],['line',{'x1':'12','x2':'12.01','y1':'16','y2':'16'}]];
export const CircleCheck = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'m16 9-5.5 5.5L8 12'}]];
export const CircleHelp = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5'}],['path',{d:'M12 17h.01'}]];
export const CirclePause = [['circle',{cx:'12',cy:'12',r:'10'}],['line',{x1:'10',x2:'10',y1:'15',y2:'9'}],['line',{x1:'14',x2:'14',y1:'15',y2:'9'}]];
export const CirclePlus = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M8 12h8'}],['path',{d:'M12 8v8'}]];
export const CircleSlash = [['circle',{cx:'12',cy:'12',r:'10'}],['line',{x1:'9',x2:'15',y1:'15',y2:'9'}]];
export const CircleUser = [['circle',{cx:'12',cy:'12',r:'10'}],['circle',{cx:'12',cy:'10',r:'3'}],['path',{d:'M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662'}]];
export const CircleX = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'m15 9-6 6'}],['path',{d:'m9 9 6 6'}]];
export const Clipboard = [['rect',{width:'8',height:'4',x:'8',y:'2',rx:'1',ry:'1'}],['path',{d:'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'}]];
export const ClipboardCheck = [['rect',{width:'8',height:'4',x:'8',y:'2',rx:'1',ry:'1'}],['path',{d:'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'}],['path',{d:'m9 14 2 2 4-4'}]];
export const ClipboardList = [['rect',{width:'8',height:'4',x:'8',y:'2',rx:'1',ry:'1'}],['path',{d:'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'}],['path',{d:'M12 11h4'}],['path',{d:'M12 16h4'}],['path',{d:'M8 11h.01'}],['path',{d:'M8 16h.01'}]];
export const ClipboardPaste = [['path',{d:'M12 14h8'}],['path',{d:'M16 4h2a2 2 0 0 1 2 2v2.37'}],['path',{d:'m17 17 3-3-3-3'}],['path',{d:'M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-.37'}],['rect',{x:'8',y:'2',width:'8',height:'4',rx:'1'}]];
export const Clock = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M12 6v6l4 2'}]];
export const Cloud = [['path',{d:'M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9'}]];
export const CloudUpload = [['path',{d:'M12 13v8'}],['path',{d:'M5 16.75A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742'}],['path',{d:'m9 16 3-3 3 3'}]];
export const Code = [['path',{d:'m16 18 6-6-6-6'}],['path',{d:'m8 6-6 6 6 6'}]];
export const Coins = [['path',{d:'M13.744 17.736a6 6 0 1 1-7.48-7.48'}],['path',{d:'M15 6h1v4'}],['path',{d:'m6.134 14.768.866-.5 2 3.464'}],['circle',{cx:'16',cy:'8',r:'6'}]];
export const Columns3 = [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2'}],['path',{d:'M9 3v18'}],['path',{d:'M15 3v18'}]];
export const Container = [['path',{d:'M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z'}],['path',{d:'M10 21.9V14L2.1 9.1'}],['path',{d:'m10 14 11.9-6.9'}],['path',{d:'M14 19.8v-8.1'}],['path',{d:'M18 17.5V9.4'}]];
export const Copy = [['rect',{width:'14',height:'14',x:'8',y:'8',rx:'2',ry:'2'}],['path',{d:'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'}]];
export const CopyCheck = [['path',{d:'m12 15 2 2 4-4'}],['rect',{width:'14',height:'14',x:'8',y:'8',rx:'2',ry:'2'}],['path',{d:'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'}]];
export const CornerDownLeft = [['path',{d:'M20 4v7a4 4 0 0 1-4 4H4'}],['path',{d:'m9 10-5 5 5 5'}]];
export const CreditCard = [['rect',{width:'20',height:'14',x:'2',y:'5',rx:'2'}],['line',{x1:'2',x2:'22',y1:'10',y2:'10'}],['path',{d:'M6 14h2'}]];
export const Database = [['ellipse',{cx:'12',cy:'5',rx:'9',ry:'3'}],['path',{d:'M3 5v14a9 3 0 0 0 18 0V5'}],['path',{d:'M3 12a9 3 0 0 0 18 0'}]];
export const DollarSign = [['path',{d:'M12 3v18'}],['path',{d:'M17 5H9.5a1 1 0 0 0 0 7h5a1 1 0 0 1 0 7H6'}]];
export const Download = [['path',{d:'M12 15V3'}],['path',{d:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'}],['path',{d:'m7 10 5 5 5-5'}]];
export const Ellipsis = [['circle',{cx:'12',cy:'12',r:'1'}],['circle',{cx:'19',cy:'12',r:'1'}],['circle',{cx:'5',cy:'12',r:'1'}]];
export const EllipsisVertical = [['circle',{cx:'12',cy:'12',r:'1'}],['circle',{cx:'12',cy:'5',r:'1'}],['circle',{cx:'12',cy:'19',r:'1'}]];
export const ExternalLink = [['path',{d:'M15 3h6v6'}],['path',{d:'M10 14 21 3'}],['path',{d:'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'}]];
export const Eye = [['path',{d:'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'}],['circle',{cx:'12',cy:'12',r:'3'}]];
export const EyeOff = [['path',{d:'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49'}],['path',{d:'M14.084 14.158a3 3 0 0 1-4.242-4.242'}],['path',{d:'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'}],['path',{d:'m2 2 20 20'}]];
export const Factory = [['path',{d:'M12 16h.01'}],['path',{d:'M16 16h.01'}],['path',{d:'M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z'}],['path',{d:'M8 16h.01'}]];
export const File = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}]];
export const FileChartColumn = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M8 18v-1'}],['path',{d:'M12 18v-6'}],['path',{d:'M16 18v-3'}]];
export const FileCheck = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'m9 15 2 2 4-4'}]];
export const FileCheck2 = [['path',{d:'M10.5 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v6'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'m14 20 2 2 4-4'}]];
export const FileDown = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M12 18v-6'}],['path',{d:'m9 15 3 3 3-3'}]];
export const FilePen = [['path',{d:'M12.659 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v9.34'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M10.378 12.622a1 1 0 0 1 3 3.003L8.36 20.637a2 2 0 0 1-.854.506l-2.867.837a.5.5 0 0 1-.62-.62l.836-2.869a2 2 0 0 1 .506-.853z'}]];
export const FilePlus = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M9 15h6'}],['path',{d:'M12 18v-6'}]];
export const FilePlus2 = [['path',{d:'M11.35 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v5.35'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M14 19h6'}],['path',{d:'M17 16v6'}]];
export const FileSearch = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['circle',{cx:'11.5',cy:'14.5',r:'2.5'}],['path',{d:'M13.3 16.3 15 18'}]];
export const FileSpreadsheet = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M8 13h2'}],['path',{d:'M14 13h2'}],['path',{d:'M8 17h2'}],['path',{d:'M14 17h2'}]];
export const FileText = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M10 9H8'}],['path',{d:'M16 13H8'}],['path',{d:'M16 17H8'}]];
export const FileUp = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'M12 12v6'}],['path',{d:'m15 15-3-3-3 3'}]];
export const FileX = [['path',{d:'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'}],['path',{d:'M14 2v5a1 1 0 0 0 1 1h5'}],['path',{d:'m14.5 12.5-5 5'}],['path',{d:'m9.5 12.5 5 5'}]];
export const Filter = [['path',{d:'M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z'}]];
export const FilterX = [['path',{d:'M12.531 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341l.427-.473'}],['path',{d:'m16.5 3.5 5 5'}],['path',{d:'m21.5 3.5-5 5'}]];
export const Flag = [['path',{d:'M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528'}]];
export const Folder = [['path',{d:'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'}]];
export const FolderOpen = [['path',{d:'m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2'}]];
export const Forklift = [['path',{d:'M12 12H5a2 2 0 0 0-2 2v5'}],['path',{d:'M15 19h7'}],['path',{d:'M16 19V2'}],['path',{d:'M6 12V7a2 2 0 0 1 2-2h2.172a2 2 0 0 1 1.414.586l3.828 3.828A2 2 0 0 1 16 10.828'}],['path',{d:'M7 19h4'}],['circle',{cx:'13',cy:'19',r:'2'}],['circle',{cx:'5',cy:'19',r:'2'}]];
export const Forward = [['path',{d:'m15 17 5-5-5-5'}],['path',{d:'M4 18v-2a4 4 0 0 1 4-4h12'}]];
export const Fuel = [['path',{d:'M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0v-6.998a2 2 0 0 0-.59-1.42L18 5'}],['path',{d:'M14 21V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16'}],['path',{d:'M2 21h13'}],['path',{d:'M3 9h11'}]];
export const Gauge = [['path',{d:'m12 14 4-4'}],['path',{d:'M3.34 19a10 10 0 1 1 17.32 0'}]];
export const GitBranch = [['path',{d:'M15 6a9 9 0 0 0-9 9V3'}],['circle',{cx:'18',cy:'6',r:'3'}],['circle',{cx:'6',cy:'18',r:'3'}]];
export const Globe = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20'}],['path',{d:'M2 12h20'}]];
export const GripVertical = [['circle',{cx:'9',cy:'12',r:'1'}],['circle',{cx:'9',cy:'5',r:'1'}],['circle',{cx:'9',cy:'19',r:'1'}],['circle',{cx:'15',cy:'12',r:'1'}],['circle',{cx:'15',cy:'5',r:'1'}],['circle',{cx:'15',cy:'19',r:'1'}]];
export const Group = [['path',{d:'M3 7V5c0-1.1.9-2 2-2h2'}],['path',{d:'M17 3h2c1.1 0 2 .9 2 2v2'}],['path',{d:'M21 17v2c0 1.1-.9 2-2 2h-2'}],['path',{d:'M7 21H5c-1.1 0-2-.9-2-2v-2'}],['rect',{width:'7',height:'5',x:'7',y:'7',rx:'1'}],['rect',{width:'7',height:'5',x:'10',y:'12',rx:'1'}]];
export const Hand = [['path',{d:'M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2'}],['path',{d:'M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2'}],['path',{d:'M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8'}],['path',{d:'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15'}]];
export const HandCoins = [['path',{d:'M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17'}],['path',{d:'m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9'}],['path',{d:'m2 16 6 6'}],['circle',{cx:'16',cy:'9',r:'2.9'}],['circle',{cx:'6',cy:'5',r:'3'}]];
export const Handshake = [['path',{d:'m11 17 2 2a1 1 0 1 0 3-3'}],['path',{d:'m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4'}],['path',{d:'m21 3 1 11h-2'}],['path',{d:'M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3'}],['path',{d:'M3 4h8'}]];
export const HardDrive = [['path',{d:'M10 16h.01'}],['path',{d:'M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'}],['path',{d:'M21.946 12.013H2.054'}],['path',{d:'M6 16h.01'}]];
export const Headset = [['path',{d:'M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z'}],['path',{d:'M21 16v2a4 4 0 0 1-4 4h-5'}]];
export const History = [['path',{d:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'}],['path',{d:'M3 3v5h5'}],['path',{d:'M12 7v5l4 2'}]];
export const Hourglass = [['path',{d:'M5 22h14'}],['path',{d:'M5 2h14'}],['path',{d:'M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22'}],['path',{d:'M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2'}]];
export const House = [['path',{d:'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'}],['path',{d:'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'}]];
export const IdCard = [['path',{d:'M13 19a4 4 0 0 0-8 0'}],['path',{d:'M16 10h2'}],['path',{d:'M16 14h2'}],['circle',{cx:'9',cy:'12',r:'3'}],['rect',{x:'2',y:'5',width:'20',height:'14',rx:'2'}]];
export const Image = [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2',ry:'2'}],['circle',{cx:'9',cy:'9',r:'2'}],['path',{d:'m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'}]];
export const Inbox = [['polyline',{points:'22 12 16 12 14 15 10 15 8 12 2 12'}],['path',{d:'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11'}]];
export const Info = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M12 16v-4'}],['path',{d:'M12 8h.01'}]];
export const Key = [['path',{d:'m2 21 9.6-9.6'}],['path',{d:'m7.5 15.5 2.3 2.3a1 1 0 0 1 0 1.4l-2.1 2.1a1 1 0 0 1-1.4 0L4 19'}],['circle',{cx:'15.5',cy:'7.5',r:'5.5'}]];
export const KeyRound = [['path',{d:'M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z'}],['circle',{cx:'16.5',cy:'7.5',r:'.5',fill:'currentColor'}]];
export const Landmark = [['path',{d:'M10 18v-7'}],['path',{d:'M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z'}],['path',{d:'M14 18v-7'}],['path',{d:'M18 18v-7'}],['path',{d:'M3 22h18'}],['path',{d:'M6 18v-7'}]];
export const Laptop = [['path',{d:'M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z'}],['path',{d:'M20.054 15.987H3.946'}]];
export const LayoutDashboard = [['rect',{width:'7',height:'9',x:'3',y:'3',rx:'1'}],['rect',{width:'7',height:'5',x:'14',y:'3',rx:'1'}],['rect',{width:'7',height:'9',x:'14',y:'12',rx:'1'}],['rect',{width:'7',height:'5',x:'3',y:'16',rx:'1'}]];
export const LayoutGrid = [['rect',{width:'7',height:'7',x:'3',y:'3',rx:'1'}],['rect',{width:'7',height:'7',x:'14',y:'3',rx:'1'}],['rect',{width:'7',height:'7',x:'14',y:'14',rx:'1'}],['rect',{width:'7',height:'7',x:'3',y:'14',rx:'1'}]];
export const Leaf = [['path',{d:'M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20'}],['path',{d:'M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13'}]];
export const LifeBuoy = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'m4.93 4.93 4.24 4.24'}],['path',{d:'m14.83 9.17 4.24-4.24'}],['path',{d:'m14.83 14.83 4.24 4.24'}],['path',{d:'m9.17 14.83-4.24 4.24'}],['circle',{cx:'12',cy:'12',r:'4'}]];
export const Link = [['path',{d:'m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13'}],['path',{d:'m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11'}],['path',{d:'m9 15 6-6'}]];
export const List = [['path',{d:'M3 5h.01'}],['path',{d:'M3 12h.01'}],['path',{d:'M3 19h.01'}],['path',{d:'M8 5h13'}],['path',{d:'M8 12h13'}],['path',{d:'M8 19h13'}]];
export const ListFilter = [['path',{d:'M2 5h20'}],['path',{d:'M6 12h12'}],['path',{d:'M9 19h6'}]];
export const Loader2 = [['path',{d:'M21 12a9 9 0 1 1-6.219-8.56'}]];
export const Lock = [['rect',{width:'18',height:'11',x:'3',y:'11',rx:'2',ry:'2'}],['path',{d:'M7 11V7a5 5 0 0 1 10 0v4'}]];
export const LockOpen = [['rect',{width:'18',height:'11',x:'3',y:'11',rx:'2',ry:'2'}],['path',{d:'M7 11V7a5 5 0 0 1 9.9-1'}]];
export const LogIn = [['path',{d:'m10 17 5-5-5-5'}],['path',{d:'M15 12H3'}],['path',{d:'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4'}]];
export const LogOut = [['path',{d:'m16 17 5-5-5-5'}],['path',{d:'M21 12H9'}],['path',{d:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'}]];
export const Mail = [['path',{d:'m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7'}],['rect',{x:'2',y:'4',width:'20',height:'16',rx:'2'}]];
export const Map = [['path',{d:'M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z'}],['path',{d:'M15 5.764v15'}],['path',{d:'M9 3.236v15'}]];
export const MapPin = [['path',{d:'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0'}],['circle',{cx:'12',cy:'10',r:'3'}]];
export const Maximize = [['path',{d:'M8 3H5a2 2 0 0 0-2 2v3'}],['path',{d:'M21 8V5a2 2 0 0 0-2-2h-3'}],['path',{d:'M3 16v3a2 2 0 0 0 2 2h3'}],['path',{d:'M16 21h3a2 2 0 0 0 2-2v-3'}]];
export const Menu = [['path',{d:'M4 5h16'}],['path',{d:'M4 12h16'}],['path',{d:'M4 19h16'}]];
export const MessageCircle = [['path',{d:'M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719'}]];
export const MessageSquare = [['path',{d:'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z'}]];
export const MessagesSquare = [['path',{d:'M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z'}],['path',{d:'M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1'}]];
export const Minimize = [['path',{d:'M8 3v3a2 2 0 0 1-2 2H3'}],['path',{d:'M21 8h-3a2 2 0 0 1-2-2V3'}],['path',{d:'M3 16h3a2 2 0 0 1 2 2v3'}],['path',{d:'M16 21v-3a2 2 0 0 1 2-2h3'}]];
export const Minus = [['path',{d:'M5 12h14'}]];
export const MinusCircle = [['circle',{cx:'12',cy:'12',r:'10'}],['path',{d:'M8 12h8'}]];
export const Monitor = [['rect',{width:'20',height:'14',x:'2',y:'3',rx:'2'}],['line',{x1:'8',x2:'16',y1:'21',y2:'21'}],['line',{x1:'12',x2:'12',y1:'17',y2:'21'}]];
export const Moon = [['path',{d:'M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'}]];
export const OctagonAlert = [['path',{d:'M12 16h.01'}],['path',{d:'M12 8v4'}],['path',{d:'M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z'}]];
export const Package = [['path',{d:'M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z'}],['path',{d:'M12 22V12'}],['polyline',{points:'3.29 7 12 12 20.71 7'}],['path',{d:'m7.5 4.27 9 5.15'}]];
export const PackageCheck = [['path',{d:'M12 22V12'}],['path',{d:'m16 17 2 2 4-4'}],['path',{d:'M21 11.127V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.32-.753'}],['path',{d:'M3.29 7 12 12l8.71-5'}],['path',{d:'m7.5 4.27 8.997 5.148'}]];
export const PackagePlus = [['path',{d:'M12 22V12'}],['path',{d:'M16 17h6'}],['path',{d:'M19 14v6'}],['path',{d:'M21 10.535V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.675-.955'}],['path',{d:'M3.29 7 12 12l8.71-5'}],['path',{d:'m7.5 4.27 8.997 5.148'}]];
export const PackageSearch = [['path',{d:'M12 22V12'}],['path',{d:'M20.27 18.27 22 20'}],['path',{d:'M21 10.498V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l.98-.559'}],['path',{d:'M3.29 7 12 12l8.71-5'}],['path',{d:'m7.5 4.27 8.997 5.148'}],['circle',{cx:'18.5',cy:'16.5',r:'2.5'}]];
export const PanelLeft = [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2'}],['path',{d:'M9 3v18'}]];
export const Paperclip = [['path',{d:'m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551'}]];
export const Pencil = [['path',{d:'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z'}],['path',{d:'m15 5 4 4'}]];
export const Percent = [['line',{x1:'19',x2:'5',y1:'5',y2:'19'}],['circle',{cx:'6.5',cy:'6.5',r:'2.5'}],['circle',{cx:'17.5',cy:'17.5',r:'2.5'}]];
export const Phone = [['path',{d:'M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384'}]];
export const PiggyBank = [['path',{d:'M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z'}],['path',{d:'M16 10h.01'}],['path',{d:'M2 8v1a2 2 0 0 0 2 2h1'}]];
export const Pin = [['path',{d:'M12 17v5'}],['path',{d:'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z'}]];
export const Plane = [['path',{d:'M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2'}]];
export const Play = [['path',{d:'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'}]];
export const Plug = [['path',{d:'M12 22v-5'}],['path',{d:'M15 8V2'}],['path',{d:'M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z'}],['path',{d:'M9 8V2'}]];
export const Plus = [['path',{d:'M5 12h14'}],['path',{d:'M12 5v14'}]];
export const Power = [['path',{d:'M12 2v10'}],['path',{d:'M18.4 6.6a9 9 0 1 1-12.77.04'}]];
export const Printer = [['path',{d:'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'}],['path',{d:'M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6'}],['rect',{x:'6',y:'14',width:'12',height:'8',rx:'1'}]];
export const QrCode = [['rect',{width:'5',height:'5',x:'3',y:'3',rx:'1'}],['rect',{width:'5',height:'5',x:'16',y:'3',rx:'1'}],['rect',{width:'5',height:'5',x:'3',y:'16',rx:'1'}],['path',{d:'M21 16h-3a2 2 0 0 0-2 2v3'}],['path',{d:'M21 21v.01'}],['path',{d:'M12 7v3a2 2 0 0 1-2 2H7'}],['path',{d:'M3 12h.01'}],['path',{d:'M12 3h.01'}],['path',{d:'M12 16v.01'}],['path',{d:'M16 12h1'}],['path',{d:'M21 12v.01'}],['path',{d:'M12 21v-1'}]];
export const Receipt = [['path',{d:'M12 17V7'}],['path',{d:'M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8'}],['path',{d:'M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z'}]];
export const ReceiptText = [['path',{d:'M13 16H8'}],['path',{d:'M14 8H8'}],['path',{d:'M16 12H8'}],['path',{d:'M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z'}]];
export const Redo2 = [['path',{d:'m15 14 5-5-5-5'}],['path',{d:'M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13'}]];
export const RefreshCw = [['path',{d:'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8'}],['path',{d:'M21 3v5h-5'}],['path',{d:'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16'}],['path',{d:'M8 16H3v5'}]];
export const Reply = [['path',{d:'M20 18v-2a4 4 0 0 0-4-4H4'}],['path',{d:'m9 17-5-5 5-5'}]];
export const RotateCcw = [['path',{d:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'}],['path',{d:'M3 3v5h5'}]];
export const RotateCw = [['path',{d:'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8'}],['path',{d:'M21 3v5h-5'}]];
export const Route = [['path',{d:'M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15'}],['circle',{cx:'18',cy:'19',r:'3'}],['circle',{cx:'6',cy:'5',r:'3'}]];
export const Save = [['path',{d:'M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z'}],['path',{d:'M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7'}],['path',{d:'M7 3v4a1 1 0 0 0 1 1h7'}]];
export const Scale = [['path',{d:'M12 3v18'}],['path',{d:'m19 8 3 8a5 5 0 0 1-6 0zV7'}],['path',{d:'M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1'}],['path',{d:'m5 8 3 8a5 5 0 0 1-6 0zV7'}],['path',{d:'M7 21h10'}]];
export const ScanBarcode = [['path',{d:'M3 7V5a2 2 0 0 1 2-2h2'}],['path',{d:'M17 3h2a2 2 0 0 1 2 2v2'}],['path',{d:'M21 17v2a2 2 0 0 1-2 2h-2'}],['path',{d:'M7 21H5a2 2 0 0 1-2-2v-2'}],['path',{d:'M8 7v10'}],['path',{d:'M12 7v10'}],['path',{d:'M17 7v10'}]];
export const ScanLine = [['path',{d:'M3 7V5a2 2 0 0 1 2-2h2'}],['path',{d:'M17 3h2a2 2 0 0 1 2 2v2'}],['path',{d:'M21 17v2a2 2 0 0 1-2 2h-2'}],['path',{d:'M7 21H5a2 2 0 0 1-2-2v-2'}],['path',{d:'M7 12h10'}]];
export const Scissors = [['circle',{cx:'6',cy:'6',r:'3'}],['path',{d:'M8.12 8.12 12 12'}],['path',{d:'M20 4 8.12 15.88'}],['circle',{cx:'6',cy:'18',r:'3'}],['path',{d:'M14.8 14.8 20 20'}]];
export const Search = [['path',{d:'m21 21-4.34-4.34'}],['circle',{cx:'11',cy:'11',r:'8'}]];
export const SearchX = [['path',{d:'m13.5 8.5-5 5'}],['path',{d:'m8.5 8.5 5 5'}],['circle',{cx:'11',cy:'11',r:'8'}],['path',{d:'m21 21-4.3-4.3'}]];
export const Send = [['path',{d:'M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z'}],['path',{d:'M20.7 3.3 9.34 14.66'}]];
export const Server = [['rect',{width:'20',height:'8',x:'2',y:'2',rx:'2',ry:'2'}],['rect',{width:'20',height:'8',x:'2',y:'14',rx:'2',ry:'2'}],['line',{x1:'6',x2:'6.01',y1:'6',y2:'6'}],['line',{x1:'6',x2:'6.01',y1:'18',y2:'18'}]];
export const ServerCrash = [['path',{d:'M6 10H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2'}],['path',{d:'M6 14H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-2'}],['path',{d:'M6 6h.01'}],['path',{d:'M6 18h.01'}],['path',{d:'m13 6-4 6h6l-4 6'}]];
export const Settings = [['path',{d:'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915'}],['circle',{cx:'12',cy:'12',r:'3'}]];
export const Share2 = [['circle',{cx:'18',cy:'5',r:'3'}],['circle',{cx:'6',cy:'12',r:'3'}],['circle',{cx:'18',cy:'19',r:'3'}],['line',{x1:'8.59',x2:'15.42',y1:'13.51',y2:'17.49'}],['line',{x1:'15.41',x2:'8.59',y1:'6.51',y2:'10.49'}]];
export const Shield = [['path',{d:'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'}]];
export const ShieldAlert = [['path',{d:'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'}],['path',{d:'M12 8v4'}],['path',{d:'M12 16h.01'}]];
export const ShieldCheck = [['path',{d:'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'}],['path',{d:'m9 12 2 2 4-4'}]];
export const Ship = [['path',{d:'M12 2v2'}],['path',{d:'M12 9.189V13'}],['path',{d:'M19 12V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6'}],['path',{d:'M19.38 19A11.6 11.6 0 0 0 21 13l-8.188-3.639a2 2 0 0 0-1.624 0L3 13.001a11.6 11.6 0 0 0 2.81 7.76'}],['path',{d:'M2 20c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1'}]];
export const ShoppingCart = [['path',{d:'m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18'}],['path',{d:'M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25'}],['circle',{cx:'18',cy:'20',r:'2'}],['circle',{cx:'8',cy:'20',r:'2'}]];
export const Siren = [['path',{d:'M7 18v-6a5 5 0 1 1 10 0v6'}],['path',{d:'M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z'}],['path',{d:'M21 12h1'}],['path',{d:'M18.5 4.5 18 5'}],['path',{d:'M2 12h1'}],['path',{d:'M12 2v1'}],['path',{d:'m4.929 4.929.707.707'}],['path',{d:'M12 12v6'}]];
export const SlidersHorizontal = [['path',{d:'M10 5H3'}],['path',{d:'M12 19H3'}],['path',{d:'M14 3v4'}],['path',{d:'M16 17v4'}],['path',{d:'M21 12h-9'}],['path',{d:'M21 19h-5'}],['path',{d:'M21 5h-7'}],['path',{d:'M8 10v4'}],['path',{d:'M8 12H3'}]];
export const Smartphone = [['rect',{x:'6',y:'2',width:'12',height:'20',rx:'2',ry:'2'}],['path',{d:'M12 18h.01'}]];
export const Sparkles = [['path',{d:'M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z'}],['path',{d:'M20 2v4'}],['path',{d:'M22 4h-4'}],['circle',{cx:'4',cy:'20',r:'2'}]];
export const Split = [['path',{d:'M16 3h5v5'}],['path',{d:'M8 3H3v5'}],['path',{d:'M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3'}],['path',{d:'m15 9 6-6'}]];
export const Sprout = [['path',{d:'M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3'}],['path',{d:'M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4'}],['path',{d:'M5 21h14'}]];
export const SquareCheck = [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2'}],['path',{d:'m16 9-5.5 5.5L8 12'}]];
export const SquareDashed = [['path',{d:'M5 3a2 2 0 0 0-2 2'}],['path',{d:'M19 3a2 2 0 0 1 2 2'}],['path',{d:'M21 19a2 2 0 0 1-2 2'}],['path',{d:'M5 21a2 2 0 0 1-2-2'}],['path',{d:'M9 3h1'}],['path',{d:'M9 21h1'}],['path',{d:'M14 3h1'}],['path',{d:'M14 21h1'}],['path',{d:'M3 9v1'}],['path',{d:'M21 9v1'}],['path',{d:'M3 14v1'}],['path',{d:'M21 14v1'}]];
export const SquareKanban = [['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2'}],['path',{d:'M8 7v7'}],['path',{d:'M12 7v4'}],['path',{d:'M16 7v9'}]];
export const SquarePen = [['path',{d:'M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7'}],['path',{d:'M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z'}]];
export const Star = [['path',{d:'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z'}]];
export const StickyNote = [['path',{d:'M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z'}],['path',{d:'M15 3v5a1 1 0 0 0 1 1h5'}]];
export const Store = [['path',{d:'M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5'}],['path',{d:'M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244'}],['path',{d:'M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05'}]];
export const Sun = [['circle',{cx:'12',cy:'12',r:'4'}],['path',{d:'M12 2v2'}],['path',{d:'M12 20v2'}],['path',{d:'m4.93 4.93 1.41 1.41'}],['path',{d:'m17.66 17.66 1.41 1.41'}],['path',{d:'M2 12h2'}],['path',{d:'M20 12h2'}],['path',{d:'m6.34 17.66-1.41 1.41'}],['path',{d:'m19.07 4.93-1.41 1.41'}]];
export const Table = [['path',{d:'M12 3v18'}],['rect',{width:'18',height:'18',x:'3',y:'3',rx:'2'}],['path',{d:'M3 9h18'}],['path',{d:'M3 15h18'}]];
export const Tablet = [['rect',{width:'16',height:'20',x:'4',y:'2',rx:'2',ry:'2'}],['line',{x1:'12',x2:'12.01',y1:'18',y2:'18'}]];
export const Tag = [['path',{d:'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z'}],['circle',{cx:'7.5',cy:'7.5',r:'.5',fill:'currentColor'}]];
export const Target = [['circle',{cx:'12',cy:'12',r:'10'}],['circle',{cx:'12',cy:'12',r:'6'}],['circle',{cx:'12',cy:'12',r:'2'}]];
export const ThumbsUp = [['path',{d:'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88'}],['path',{d:'M7 10v12'}]];
export const Ticket = [['path',{d:'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z'}],['path',{d:'M13 5v2'}],['path',{d:'M13 17v2'}],['path',{d:'M13 11v2'}]];
export const Timer = [['line',{x1:'10',x2:'14',y1:'2',y2:'2'}],['line',{x1:'12',x2:'15',y1:'14',y2:'11'}],['circle',{cx:'12',cy:'14',r:'8'}]];
export const Tractor = [['path',{d:'m10 11 11 .9a1 1 0 0 1 .8 1.1l-.665 4.158a1 1 0 0 1-.988.842H20'}],['path',{d:'M16 18h-5'}],['path',{d:'M18 5a1 1 0 0 0-1 1v5.573'}],['path',{d:'M3 4h8.129a1 1 0 0 1 .99.863L13 11.246'}],['path',{d:'M4 11V4'}],['path',{d:'M7 15h.01'}],['path',{d:'M8 10.1V4'}],['circle',{cx:'18',cy:'18',r:'2'}],['circle',{cx:'7',cy:'15',r:'5'}]];
export const Trash = [['path',{d:'M10 11v6'}],['path',{d:'M14 11v6'}],['path',{d:'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6'}],['path',{d:'M3 6h18'}],['path',{d:'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'}]];
export const Trash2 = [['path',{d:'M10 11v6'}],['path',{d:'M14 11v6'}],['path',{d:'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6'}],['path',{d:'M3 6h18'}],['path',{d:'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'}]];
export const TrendingDown = [['path',{d:'M16 17h6v-6'}],['path',{d:'m22 17-8.5-8.5-5 5L2 7'}]];
export const TrendingUp = [['path',{d:'M16 7h6v6'}],['path',{d:'m22 7-8.5 8.5-5-5L2 17'}]];
export const TriangleAlert = [['path',{d:'m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3'}],['path',{d:'M12 9v4'}],['path',{d:'M12 17h.01'}]];
export const Truck = [['path',{d:'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2'}],['path',{d:'M15 18H9'}],['path',{d:'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14'}],['circle',{cx:'17',cy:'18',r:'2'}],['circle',{cx:'7',cy:'18',r:'2'}]];
export const Undo2 = [['path',{d:'M9 14 4 9l5-5'}],['path',{d:'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11'}]];
export const Ungroup = [['rect',{x:'11',y:'14',width:'10',height:'7',rx:'2'}],['rect',{x:'3',y:'3',width:'10',height:'7',rx:'2'}]];
export const Unlink = [['path',{d:'m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13'}],['path',{d:'m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11'}],['path',{d:'M17 20v2'}],['path',{d:'M2 7h2'}],['path',{d:'M20 17h2'}],['path',{d:'M7 2v2'}]];
export const Upload = [['path',{d:'M12 3v12'}],['path',{d:'m17 8-5-5-5 5'}],['path',{d:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'}]];
export const User = [['path',{d:'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'}],['circle',{cx:'12',cy:'7',r:'4'}]];
export const UserCheck = [['path',{d:'m16 11 2 2 4-4'}],['path',{d:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}],['circle',{cx:'9',cy:'7',r:'4'}]];
export const UserCog = [['path',{d:'M10 15H6a4 4 0 0 0-4 4v2'}],['path',{d:'m14.305 16.53.923-.382'}],['path',{d:'m15.228 13.852-.923-.383'}],['path',{d:'m16.852 12.228-.383-.923'}],['path',{d:'m16.852 17.772-.383.924'}],['path',{d:'m19.148 12.228.383-.923'}],['path',{d:'m19.53 18.696-.382-.924'}],['path',{d:'m20.772 13.852.924-.383'}],['path',{d:'m20.772 16.148.924.383'}],['circle',{cx:'18',cy:'15',r:'3'}],['circle',{cx:'9',cy:'7',r:'4'}]];
export const UserMinus = [['path',{d:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}],['circle',{cx:'9',cy:'7',r:'4'}],['line',{x1:'22',x2:'16',y1:'11',y2:'11'}]];
export const UserPlus = [['path',{d:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}],['circle',{cx:'9',cy:'7',r:'4'}],['line',{x1:'19',x2:'19',y1:'8',y2:'14'}],['line',{x1:'22',x2:'16',y1:'11',y2:'11'}]];
export const UserRound = [['circle',{cx:'12',cy:'8',r:'5'}],['path',{d:'M20 21a8 8 0 0 0-16 0'}]];
export const Users = [['path',{d:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}],['path',{d:'M16 3.128a4 4 0 0 1 0 7.744'}],['path',{d:'M22 21v-2a4 4 0 0 0-3-3.87'}],['circle',{cx:'9',cy:'7',r:'4'}]];
export const UserX = [['path',{d:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}],['circle',{cx:'9',cy:'7',r:'4'}],['line',{x1:'17',x2:'22',y1:'8',y2:'13'}],['line',{x1:'22',x2:'17',y1:'8',y2:'13'}]];
export const Wallet = [['path',{d:'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1'}],['path',{d:'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4'}]];
export const WandSparkles = [['path',{d:'m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72'}],['path',{d:'m14 7 3 3'}],['path',{d:'M5 6v4'}],['path',{d:'M19 14v4'}],['path',{d:'M10 2v2'}],['path',{d:'M7 8H3'}],['path',{d:'M21 16h-4'}],['path',{d:'M11 3H9'}]];
export const Warehouse = [['path',{d:'M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11'}],['path',{d:'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z'}],['path',{d:'M6 13h12'}],['path',{d:'M6 17h12'}]];
export const Wheat = [['path',{d:'M2 22 16 8'}],['path',{d:'M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94'}],['path',{d:'M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94'}],['path',{d:'M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94'}],['path',{d:'M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4'}],['path',{d:'M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0'}],['path',{d:'M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0'}],['path',{d:'M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0'}]];
export const Wifi = [['path',{d:'M12 20h.01'}],['path',{d:'M2 8.82a15 15 0 0 1 20 0'}],['path',{d:'M5 12.859a10 10 0 0 1 14 0'}],['path',{d:'M8.5 16.429a5 5 0 0 1 7 0'}]];
export const WifiOff = [['path',{d:'M12 20h.01'}],['path',{d:'M8.5 16.429a5 5 0 0 1 7 0'}],['path',{d:'M5 12.859a10 10 0 0 1 5.17-2.69'}],['path',{d:'M19 12.859a10 10 0 0 0-2.007-1.523'}],['path',{d:'M2 8.82a15 15 0 0 1 4.177-2.643'}],['path',{d:'M22 8.82a15 15 0 0 0-11.288-3.764'}],['path',{d:'m2 2 20 20'}]];
export const Workflow = [['rect',{width:'8',height:'8',x:'3',y:'3',rx:'2'}],['path',{d:'M7 11v4a2 2 0 0 0 2 2h4'}],['rect',{width:'8',height:'8',x:'13',y:'13',rx:'2'}]];
export const Wrench = [['path',{d:'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z'}]];
export const X = [['path',{d:'M18 6 6 18'}],['path',{d:'m6 6 12 12'}]];
export const ZoomIn = [['circle',{cx:'11',cy:'11',r:'8'}],['line',{x1:'21',x2:'16.65',y1:'21',y2:'16.65'}],['line',{x1:'11',x2:'11',y1:'8',y2:'14'}],['line',{x1:'8',x2:'14',y1:'11',y2:'11'}]];
export const ZoomOut = [['circle',{cx:'11',cy:'11',r:'8'}],['line',{x1:'21',x2:'16.65',y1:'21',y2:'16.65'}],['line',{x1:'8',x2:'14',y1:'11',y2:'11'}]];
