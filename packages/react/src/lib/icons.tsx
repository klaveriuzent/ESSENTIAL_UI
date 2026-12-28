/*
 * Icons used inside the components, so apps do not have to install an icon package for them.
 * Same props as before: size (24), color (currentColor), strokeWidth (2), className, and any SVG
 * attribute. Without aria-label / title / children the icon is hidden from screen readers.
 * Apps import them from '@/components' with an Icon suffix (CheckIcon, SearchIcon, ...) and may also use
 * any other icon set for their own icons, e.g. icon={<Bell />}.
 *
 * To add one: put its shape in the core package's icons.ts (24x24 viewBox, stroke-based shapes), then add an
 * `export const Name = icon('Name', shapes.Name)` line here with the same @__PURE__ annotation as the others (it
 * lets bundlers drop the icons an app does not use), and an alias in the export list at the bottom, both in
 * alphabetical order. Shapes so far come from
 * v1.84.0 of the set below; a few keep their older, better known name (TriangleAlert, History, ...).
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
// the shapes live in the core package; this file turns them into React components
import * as shapes from '@klaveriuzent/essential-ui-core/icons.js';
import { createElement, forwardRef } from 'react';
import type { ComponentType, ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react';

/** Props of an icon: size (24), color (currentColor), strokeWidth (2), className, title and any SVG attribute. */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  /** Width and height; a number is pixels (default 24) */
  size?: number | string;
  /** Stroke color (default currentColor) */
  color?: string;
  /** Stroke width (default 2) */
  strokeWidth?: number | string;
  /** Name of a meaningful icon, rendered as its <title> (also a tooltip); adds role="img" like aria-label does */
  title?: string;
}

/** An icon: a component that takes IconProps (a built-in icon, createIcon(), or an app's own icon). */
export type IconComponent = ComponentType<IconProps>;

/** A built-in icon component (forwards its ref to the <svg>). */
export type BuiltinIcon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

/** SVG shapes of an icon: [tag, attributes] pairs on a 24x24 grid, e.g. [['path', { d: 'M5 12h14' }]]. */
export type IconShapes = ReadonlyArray<ReadonlyArray<string | Record<string, string | number>>>;

/** Built-in icon names ('ChevronDown', 'X', ...): the keys of ConfigProvider `icons`. */
export type IconName = Exclude<keyof typeof import('./icons.tsx'), `${string}Icon` | 'createIcon'>;

interface IconBaseProps extends IconProps {
  node: IconShapes;
}

const Icon = forwardRef<SVGSVGElement, IconBaseProps>(function Icon(
  { node, size = 24, color = 'currentColor', strokeWidth = 2, className, title, children, ...rest },
  ref,
) {
  // a name (aria-label, aria-labelledby or title) makes it a meaningful image; without one it is decoration
  const named = !!(rest['aria-label'] || rest['aria-labelledby'] || title);
  const labelled = named || children || rest.role;
  return createElement(
    'svg',
    {
      ref,
      xmlns: 'http://www.w3.org/2000/svg',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      className,
      'aria-hidden': labelled ? undefined : 'true',
      role: named ? 'img' : undefined,
      ...rest,
    },
    // title becomes the SVG's own <title> child: its name and, in browsers, its tooltip
    title ? createElement('title', { key: 'title' }, title) : null,
    // a shape is [tag, attributes]; the core data is typed loosely (string | attributes per entry)
    ...node.map(([tag, attrs], i) => createElement(tag as string, { key: i, ...(attrs as Record<string, string>) })),
    children,
  );
});

/** Builds an icon component from SVG shapes ([tag, attributes] pairs on a 24x24 grid). Exported as createIcon. */
function icon(name: string, node: IconShapes): BuiltinIcon {
  const Component = forwardRef<SVGSVGElement, IconProps>((props, ref) => createElement(Icon, { ref, node, ...props }));
  Component.displayName = name;
  return Component;
}

export const Activity = /* @__PURE__ */ icon('Activity', shapes.Activity);
export const AlarmClock = /* @__PURE__ */ icon('AlarmClock', shapes.AlarmClock);
export const Archive = /* @__PURE__ */ icon('Archive', shapes.Archive);
export const ArrowDown = /* @__PURE__ */ icon('ArrowDown', shapes.ArrowDown);
export const ArrowDownRight = /* @__PURE__ */ icon('ArrowDownRight', shapes.ArrowDownRight);
export const ArrowLeft = /* @__PURE__ */ icon('ArrowLeft', shapes.ArrowLeft);
export const ArrowLeftRight = /* @__PURE__ */ icon('ArrowLeftRight', shapes.ArrowLeftRight);
export const ArrowRight = /* @__PURE__ */ icon('ArrowRight', shapes.ArrowRight);
export const ArrowRightLeft = /* @__PURE__ */ icon('ArrowRightLeft', shapes.ArrowRightLeft);
export const ArrowUp = /* @__PURE__ */ icon('ArrowUp', shapes.ArrowUp);
export const ArrowUpDown = /* @__PURE__ */ icon('ArrowUpDown', shapes.ArrowUpDown);
export const ArrowUpRight = /* @__PURE__ */ icon('ArrowUpRight', shapes.ArrowUpRight);
export const AtSign = /* @__PURE__ */ icon('AtSign', shapes.AtSign);
export const BadgeCheck = /* @__PURE__ */ icon('BadgeCheck', shapes.BadgeCheck);
export const Ban = /* @__PURE__ */ icon('Ban', shapes.Ban);
export const Banknote = /* @__PURE__ */ icon('Banknote', shapes.Banknote);
export const Bell = /* @__PURE__ */ icon('Bell', shapes.Bell);
export const BellOff = /* @__PURE__ */ icon('BellOff', shapes.BellOff);
export const BellRing = /* @__PURE__ */ icon('BellRing', shapes.BellRing);
export const Bookmark = /* @__PURE__ */ icon('Bookmark', shapes.Bookmark);
export const BookOpen = /* @__PURE__ */ icon('BookOpen', shapes.BookOpen);
export const Bot = /* @__PURE__ */ icon('Bot', shapes.Bot);
export const Box = /* @__PURE__ */ icon('Box', shapes.Box);
export const Boxes = /* @__PURE__ */ icon('Boxes', shapes.Boxes);
export const Briefcase = /* @__PURE__ */ icon('Briefcase', shapes.Briefcase);
export const Building = /* @__PURE__ */ icon('Building', shapes.Building);
export const Building2 = /* @__PURE__ */ icon('Building2', shapes.Building2);
export const Calculator = /* @__PURE__ */ icon('Calculator', shapes.Calculator);
export const Calendar = /* @__PURE__ */ icon('Calendar', shapes.Calendar);
export const CalendarCheck = /* @__PURE__ */ icon('CalendarCheck', shapes.CalendarCheck);
export const CalendarClock = /* @__PURE__ */ icon('CalendarClock', shapes.CalendarClock);
export const CalendarDays = /* @__PURE__ */ icon('CalendarDays', shapes.CalendarDays);
export const CalendarOff = /* @__PURE__ */ icon('CalendarOff', shapes.CalendarOff);
export const CalendarPlus = /* @__PURE__ */ icon('CalendarPlus', shapes.CalendarPlus);
export const CalendarRange = /* @__PURE__ */ icon('CalendarRange', shapes.CalendarRange);
export const CalendarX = /* @__PURE__ */ icon('CalendarX', shapes.CalendarX);
export const Camera = /* @__PURE__ */ icon('Camera', shapes.Camera);
export const Car = /* @__PURE__ */ icon('Car', shapes.Car);
export const ChartArea = /* @__PURE__ */ icon('ChartArea', shapes.ChartArea);
export const ChartBar = /* @__PURE__ */ icon('ChartBar', shapes.ChartBar);
export const ChartColumn = /* @__PURE__ */ icon('ChartColumn', shapes.ChartColumn);
export const ChartLine = /* @__PURE__ */ icon('ChartLine', shapes.ChartLine);
export const ChartPie = /* @__PURE__ */ icon('ChartPie', shapes.ChartPie);
export const Check = /* @__PURE__ */ icon('Check', shapes.Check);
export const CheckCheck = /* @__PURE__ */ icon('CheckCheck', shapes.CheckCheck);
export const ChevronDown = /* @__PURE__ */ icon('ChevronDown', shapes.ChevronDown);
export const ChevronLeft = /* @__PURE__ */ icon('ChevronLeft', shapes.ChevronLeft);
export const ChevronRight = /* @__PURE__ */ icon('ChevronRight', shapes.ChevronRight);
export const ChevronsLeft = /* @__PURE__ */ icon('ChevronsLeft', shapes.ChevronsLeft);
export const ChevronsRight = /* @__PURE__ */ icon('ChevronsRight', shapes.ChevronsRight);
export const ChevronsUpDown = /* @__PURE__ */ icon('ChevronsUpDown', shapes.ChevronsUpDown);
export const ChevronUp = /* @__PURE__ */ icon('ChevronUp', shapes.ChevronUp);
export const Circle = /* @__PURE__ */ icon('Circle', shapes.Circle);
export const CircleAlert = /* @__PURE__ */ icon('CircleAlert', shapes.CircleAlert);
export const CircleCheck = /* @__PURE__ */ icon('CircleCheck', shapes.CircleCheck);
export const CircleHelp = /* @__PURE__ */ icon('CircleHelp', shapes.CircleHelp);
export const CirclePause = /* @__PURE__ */ icon('CirclePause', shapes.CirclePause);
export const CirclePlus = /* @__PURE__ */ icon('CirclePlus', shapes.CirclePlus);
export const CircleSlash = /* @__PURE__ */ icon('CircleSlash', shapes.CircleSlash);
export const CircleUser = /* @__PURE__ */ icon('CircleUser', shapes.CircleUser);
export const CircleX = /* @__PURE__ */ icon('CircleX', shapes.CircleX);
export const Clipboard = /* @__PURE__ */ icon('Clipboard', shapes.Clipboard);
export const ClipboardCheck = /* @__PURE__ */ icon('ClipboardCheck', shapes.ClipboardCheck);
export const ClipboardList = /* @__PURE__ */ icon('ClipboardList', shapes.ClipboardList);
export const ClipboardPaste = /* @__PURE__ */ icon('ClipboardPaste', shapes.ClipboardPaste);
export const Clock = /* @__PURE__ */ icon('Clock', shapes.Clock);
export const Cloud = /* @__PURE__ */ icon('Cloud', shapes.Cloud);
export const CloudUpload = /* @__PURE__ */ icon('CloudUpload', shapes.CloudUpload);
export const Code = /* @__PURE__ */ icon('Code', shapes.Code);
export const Coins = /* @__PURE__ */ icon('Coins', shapes.Coins);
export const Columns3 = /* @__PURE__ */ icon('Columns3', shapes.Columns3);
export const Container = /* @__PURE__ */ icon('Container', shapes.Container);
export const Copy = /* @__PURE__ */ icon('Copy', shapes.Copy);
export const CopyCheck = /* @__PURE__ */ icon('CopyCheck', shapes.CopyCheck);
export const CornerDownLeft = /* @__PURE__ */ icon('CornerDownLeft', shapes.CornerDownLeft);
export const CreditCard = /* @__PURE__ */ icon('CreditCard', shapes.CreditCard);
export const Database = /* @__PURE__ */ icon('Database', shapes.Database);
export const DollarSign = /* @__PURE__ */ icon('DollarSign', shapes.DollarSign);
export const Download = /* @__PURE__ */ icon('Download', shapes.Download);
export const Ellipsis = /* @__PURE__ */ icon('Ellipsis', shapes.Ellipsis);
export const EllipsisVertical = /* @__PURE__ */ icon('EllipsisVertical', shapes.EllipsisVertical);
export const ExternalLink = /* @__PURE__ */ icon('ExternalLink', shapes.ExternalLink);
export const Eye = /* @__PURE__ */ icon('Eye', shapes.Eye);
export const EyeOff = /* @__PURE__ */ icon('EyeOff', shapes.EyeOff);
export const Factory = /* @__PURE__ */ icon('Factory', shapes.Factory);
export const File = /* @__PURE__ */ icon('File', shapes.File);
export const FileChartColumn = /* @__PURE__ */ icon('FileChartColumn', shapes.FileChartColumn);
export const FileCheck = /* @__PURE__ */ icon('FileCheck', shapes.FileCheck);
export const FileCheck2 = /* @__PURE__ */ icon('FileCheck2', shapes.FileCheck2);
export const FileDown = /* @__PURE__ */ icon('FileDown', shapes.FileDown);
export const FilePen = /* @__PURE__ */ icon('FilePen', shapes.FilePen);
export const FilePlus = /* @__PURE__ */ icon('FilePlus', shapes.FilePlus);
export const FilePlus2 = /* @__PURE__ */ icon('FilePlus2', shapes.FilePlus2);
export const FileSearch = /* @__PURE__ */ icon('FileSearch', shapes.FileSearch);
export const FileSpreadsheet = /* @__PURE__ */ icon('FileSpreadsheet', shapes.FileSpreadsheet);
export const FileText = /* @__PURE__ */ icon('FileText', shapes.FileText);
export const FileUp = /* @__PURE__ */ icon('FileUp', shapes.FileUp);
export const FileX = /* @__PURE__ */ icon('FileX', shapes.FileX);
export const Filter = /* @__PURE__ */ icon('Filter', shapes.Filter);
export const FilterX = /* @__PURE__ */ icon('FilterX', shapes.FilterX);
export const Flag = /* @__PURE__ */ icon('Flag', shapes.Flag);
export const Folder = /* @__PURE__ */ icon('Folder', shapes.Folder);
export const FolderOpen = /* @__PURE__ */ icon('FolderOpen', shapes.FolderOpen);
export const Forklift = /* @__PURE__ */ icon('Forklift', shapes.Forklift);
export const Forward = /* @__PURE__ */ icon('Forward', shapes.Forward);
export const Fuel = /* @__PURE__ */ icon('Fuel', shapes.Fuel);
export const Gauge = /* @__PURE__ */ icon('Gauge', shapes.Gauge);
export const GitBranch = /* @__PURE__ */ icon('GitBranch', shapes.GitBranch);
export const Globe = /* @__PURE__ */ icon('Globe', shapes.Globe);
export const GripVertical = /* @__PURE__ */ icon('GripVertical', shapes.GripVertical);
export const Group = /* @__PURE__ */ icon('Group', shapes.Group);
export const Hand = /* @__PURE__ */ icon('Hand', shapes.Hand);
export const HandCoins = /* @__PURE__ */ icon('HandCoins', shapes.HandCoins);
export const Handshake = /* @__PURE__ */ icon('Handshake', shapes.Handshake);
export const HardDrive = /* @__PURE__ */ icon('HardDrive', shapes.HardDrive);
export const Headset = /* @__PURE__ */ icon('Headset', shapes.Headset);
export const History = /* @__PURE__ */ icon('History', shapes.History);
export const Hourglass = /* @__PURE__ */ icon('Hourglass', shapes.Hourglass);
export const House = /* @__PURE__ */ icon('House', shapes.House);
export const IdCard = /* @__PURE__ */ icon('IdCard', shapes.IdCard);
export const Image = /* @__PURE__ */ icon('Image', shapes.Image);
export const Inbox = /* @__PURE__ */ icon('Inbox', shapes.Inbox);
export const Info = /* @__PURE__ */ icon('Info', shapes.Info);
export const Key = /* @__PURE__ */ icon('Key', shapes.Key);
export const KeyRound = /* @__PURE__ */ icon('KeyRound', shapes.KeyRound);
export const Landmark = /* @__PURE__ */ icon('Landmark', shapes.Landmark);
export const Laptop = /* @__PURE__ */ icon('Laptop', shapes.Laptop);
export const LayoutDashboard = /* @__PURE__ */ icon('LayoutDashboard', shapes.LayoutDashboard);
export const LayoutGrid = /* @__PURE__ */ icon('LayoutGrid', shapes.LayoutGrid);
export const Leaf = /* @__PURE__ */ icon('Leaf', shapes.Leaf);
export const LifeBuoy = /* @__PURE__ */ icon('LifeBuoy', shapes.LifeBuoy);
export const Link = /* @__PURE__ */ icon('Link', shapes.Link);
export const List = /* @__PURE__ */ icon('List', shapes.List);
export const ListFilter = /* @__PURE__ */ icon('ListFilter', shapes.ListFilter);
export const Loader2 = /* @__PURE__ */ icon('Loader2', shapes.Loader2);
export const Lock = /* @__PURE__ */ icon('Lock', shapes.Lock);
export const LockOpen = /* @__PURE__ */ icon('LockOpen', shapes.LockOpen);
export const LogIn = /* @__PURE__ */ icon('LogIn', shapes.LogIn);
export const LogOut = /* @__PURE__ */ icon('LogOut', shapes.LogOut);
export const Mail = /* @__PURE__ */ icon('Mail', shapes.Mail);
export const Map = /* @__PURE__ */ icon('Map', shapes.Map);
export const MapPin = /* @__PURE__ */ icon('MapPin', shapes.MapPin);
export const Maximize = /* @__PURE__ */ icon('Maximize', shapes.Maximize);
export const Menu = /* @__PURE__ */ icon('Menu', shapes.Menu);
export const MessageCircle = /* @__PURE__ */ icon('MessageCircle', shapes.MessageCircle);
export const MessageSquare = /* @__PURE__ */ icon('MessageSquare', shapes.MessageSquare);
export const MessagesSquare = /* @__PURE__ */ icon('MessagesSquare', shapes.MessagesSquare);
export const Minimize = /* @__PURE__ */ icon('Minimize', shapes.Minimize);
export const Minus = /* @__PURE__ */ icon('Minus', shapes.Minus);
export const MinusCircle = /* @__PURE__ */ icon('MinusCircle', shapes.MinusCircle);
export const Monitor = /* @__PURE__ */ icon('Monitor', shapes.Monitor);
export const Moon = /* @__PURE__ */ icon('Moon', shapes.Moon);
export const OctagonAlert = /* @__PURE__ */ icon('OctagonAlert', shapes.OctagonAlert);
export const Package = /* @__PURE__ */ icon('Package', shapes.Package);
export const PackageCheck = /* @__PURE__ */ icon('PackageCheck', shapes.PackageCheck);
export const PackagePlus = /* @__PURE__ */ icon('PackagePlus', shapes.PackagePlus);
export const PackageSearch = /* @__PURE__ */ icon('PackageSearch', shapes.PackageSearch);
export const PanelLeft = /* @__PURE__ */ icon('PanelLeft', shapes.PanelLeft);
export const Paperclip = /* @__PURE__ */ icon('Paperclip', shapes.Paperclip);
export const Pencil = /* @__PURE__ */ icon('Pencil', shapes.Pencil);
export const Percent = /* @__PURE__ */ icon('Percent', shapes.Percent);
export const Phone = /* @__PURE__ */ icon('Phone', shapes.Phone);
export const PiggyBank = /* @__PURE__ */ icon('PiggyBank', shapes.PiggyBank);
export const Pin = /* @__PURE__ */ icon('Pin', shapes.Pin);
export const Plane = /* @__PURE__ */ icon('Plane', shapes.Plane);
export const Play = /* @__PURE__ */ icon('Play', shapes.Play);
export const Plug = /* @__PURE__ */ icon('Plug', shapes.Plug);
export const Plus = /* @__PURE__ */ icon('Plus', shapes.Plus);
export const Power = /* @__PURE__ */ icon('Power', shapes.Power);
export const Printer = /* @__PURE__ */ icon('Printer', shapes.Printer);
export const QrCode = /* @__PURE__ */ icon('QrCode', shapes.QrCode);
export const Receipt = /* @__PURE__ */ icon('Receipt', shapes.Receipt);
export const ReceiptText = /* @__PURE__ */ icon('ReceiptText', shapes.ReceiptText);
export const Redo2 = /* @__PURE__ */ icon('Redo2', shapes.Redo2);
export const RefreshCw = /* @__PURE__ */ icon('RefreshCw', shapes.RefreshCw);
export const Reply = /* @__PURE__ */ icon('Reply', shapes.Reply);
export const RotateCcw = /* @__PURE__ */ icon('RotateCcw', shapes.RotateCcw);
export const RotateCw = /* @__PURE__ */ icon('RotateCw', shapes.RotateCw);
export const Route = /* @__PURE__ */ icon('Route', shapes.Route);
export const Save = /* @__PURE__ */ icon('Save', shapes.Save);
export const Scale = /* @__PURE__ */ icon('Scale', shapes.Scale);
export const ScanBarcode = /* @__PURE__ */ icon('ScanBarcode', shapes.ScanBarcode);
export const ScanLine = /* @__PURE__ */ icon('ScanLine', shapes.ScanLine);
export const Scissors = /* @__PURE__ */ icon('Scissors', shapes.Scissors);
export const Search = /* @__PURE__ */ icon('Search', shapes.Search);
export const SearchX = /* @__PURE__ */ icon('SearchX', shapes.SearchX);
export const Send = /* @__PURE__ */ icon('Send', shapes.Send);
export const Server = /* @__PURE__ */ icon('Server', shapes.Server);
export const ServerCrash = /* @__PURE__ */ icon('ServerCrash', shapes.ServerCrash);
export const Settings = /* @__PURE__ */ icon('Settings', shapes.Settings);
export const Share2 = /* @__PURE__ */ icon('Share2', shapes.Share2);
export const Shield = /* @__PURE__ */ icon('Shield', shapes.Shield);
export const ShieldAlert = /* @__PURE__ */ icon('ShieldAlert', shapes.ShieldAlert);
export const ShieldCheck = /* @__PURE__ */ icon('ShieldCheck', shapes.ShieldCheck);
export const Ship = /* @__PURE__ */ icon('Ship', shapes.Ship);
export const ShoppingCart = /* @__PURE__ */ icon('ShoppingCart', shapes.ShoppingCart);
export const Siren = /* @__PURE__ */ icon('Siren', shapes.Siren);
export const SlidersHorizontal = /* @__PURE__ */ icon('SlidersHorizontal', shapes.SlidersHorizontal);
export const Smartphone = /* @__PURE__ */ icon('Smartphone', shapes.Smartphone);
export const Sparkles = /* @__PURE__ */ icon('Sparkles', shapes.Sparkles);
export const Split = /* @__PURE__ */ icon('Split', shapes.Split);
export const Sprout = /* @__PURE__ */ icon('Sprout', shapes.Sprout);
export const SquareCheck = /* @__PURE__ */ icon('SquareCheck', shapes.SquareCheck);
export const SquareDashed = /* @__PURE__ */ icon('SquareDashed', shapes.SquareDashed);
export const SquareKanban = /* @__PURE__ */ icon('SquareKanban', shapes.SquareKanban);
export const SquarePen = /* @__PURE__ */ icon('SquarePen', shapes.SquarePen);
export const Star = /* @__PURE__ */ icon('Star', shapes.Star);
export const StickyNote = /* @__PURE__ */ icon('StickyNote', shapes.StickyNote);
export const Store = /* @__PURE__ */ icon('Store', shapes.Store);
export const Sun = /* @__PURE__ */ icon('Sun', shapes.Sun);
export const Table = /* @__PURE__ */ icon('Table', shapes.Table);
export const Tablet = /* @__PURE__ */ icon('Tablet', shapes.Tablet);
export const Tag = /* @__PURE__ */ icon('Tag', shapes.Tag);
export const Target = /* @__PURE__ */ icon('Target', shapes.Target);
export const ThumbsUp = /* @__PURE__ */ icon('ThumbsUp', shapes.ThumbsUp);
export const Ticket = /* @__PURE__ */ icon('Ticket', shapes.Ticket);
export const Timer = /* @__PURE__ */ icon('Timer', shapes.Timer);
export const Tractor = /* @__PURE__ */ icon('Tractor', shapes.Tractor);
export const Trash = /* @__PURE__ */ icon('Trash', shapes.Trash);
export const Trash2 = /* @__PURE__ */ icon('Trash2', shapes.Trash2);
export const TrendingDown = /* @__PURE__ */ icon('TrendingDown', shapes.TrendingDown);
export const TrendingUp = /* @__PURE__ */ icon('TrendingUp', shapes.TrendingUp);
export const TriangleAlert = /* @__PURE__ */ icon('TriangleAlert', shapes.TriangleAlert);
export const Truck = /* @__PURE__ */ icon('Truck', shapes.Truck);
export const Undo2 = /* @__PURE__ */ icon('Undo2', shapes.Undo2);
export const Ungroup = /* @__PURE__ */ icon('Ungroup', shapes.Ungroup);
export const Unlink = /* @__PURE__ */ icon('Unlink', shapes.Unlink);
export const Upload = /* @__PURE__ */ icon('Upload', shapes.Upload);
export const User = /* @__PURE__ */ icon('User', shapes.User);
export const UserCheck = /* @__PURE__ */ icon('UserCheck', shapes.UserCheck);
export const UserCog = /* @__PURE__ */ icon('UserCog', shapes.UserCog);
export const UserMinus = /* @__PURE__ */ icon('UserMinus', shapes.UserMinus);
export const UserPlus = /* @__PURE__ */ icon('UserPlus', shapes.UserPlus);
export const UserRound = /* @__PURE__ */ icon('UserRound', shapes.UserRound);
export const Users = /* @__PURE__ */ icon('Users', shapes.Users);
export const UserX = /* @__PURE__ */ icon('UserX', shapes.UserX);
export const Wallet = /* @__PURE__ */ icon('Wallet', shapes.Wallet);
export const WandSparkles = /* @__PURE__ */ icon('WandSparkles', shapes.WandSparkles);
export const Warehouse = /* @__PURE__ */ icon('Warehouse', shapes.Warehouse);
export const Wheat = /* @__PURE__ */ icon('Wheat', shapes.Wheat);
export const Wifi = /* @__PURE__ */ icon('Wifi', shapes.Wifi);
export const WifiOff = /* @__PURE__ */ icon('WifiOff', shapes.WifiOff);
export const Workflow = /* @__PURE__ */ icon('Workflow', shapes.Workflow);
export const Wrench = /* @__PURE__ */ icon('Wrench', shapes.Wrench);
export const X = /* @__PURE__ */ icon('X', shapes.X);
export const ZoomIn = /* @__PURE__ */ icon('ZoomIn', shapes.ZoomIn);
export const ZoomOut = /* @__PURE__ */ icon('ZoomOut', shapes.ZoomOut);

// Public names (exported from '@/components' with an Icon suffix, so they never clash with a component)
export {
  icon as createIcon,
  Activity as ActivityIcon,
  AlarmClock as AlarmClockIcon,
  Archive as ArchiveIcon,
  ArrowDown as ArrowDownIcon,
  ArrowDownRight as ArrowDownRightIcon,
  ArrowLeft as ArrowLeftIcon,
  ArrowLeftRight as ArrowLeftRightIcon,
  ArrowRight as ArrowRightIcon,
  ArrowRightLeft as ArrowRightLeftIcon,
  ArrowUp as ArrowUpIcon,
  ArrowUpDown as ArrowUpDownIcon,
  ArrowUpRight as ArrowUpRightIcon,
  AtSign as AtSignIcon,
  BadgeCheck as BadgeCheckIcon,
  Ban as BanIcon,
  Banknote as BanknoteIcon,
  Bell as BellIcon,
  BellOff as BellOffIcon,
  BellRing as BellRingIcon,
  Bookmark as BookmarkIcon,
  BookOpen as BookOpenIcon,
  Bot as BotIcon,
  Box as BoxIcon,
  Boxes as BoxesIcon,
  Briefcase as BriefcaseIcon,
  Building as BuildingIcon,
  Building2 as Building2Icon,
  Calculator as CalculatorIcon,
  Calendar as CalendarIcon,
  CalendarCheck as CalendarCheckIcon,
  CalendarClock as CalendarClockIcon,
  CalendarDays as CalendarDaysIcon,
  CalendarOff as CalendarOffIcon,
  CalendarPlus as CalendarPlusIcon,
  CalendarRange as CalendarRangeIcon,
  CalendarX as CalendarXIcon,
  Camera as CameraIcon,
  Car as CarIcon,
  ChartArea as ChartAreaIcon,
  ChartBar as ChartBarIcon,
  ChartColumn as ChartColumnIcon,
  ChartLine as ChartLineIcon,
  ChartPie as ChartPieIcon,
  Check as CheckIcon,
  CheckCheck as CheckCheckIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronsLeft as ChevronsLeftIcon,
  ChevronsRight as ChevronsRightIcon,
  ChevronsUpDown as ChevronsUpDownIcon,
  ChevronUp as ChevronUpIcon,
  Circle as CircleIcon,
  CircleAlert as CircleAlertIcon,
  CircleCheck as CircleCheckIcon,
  CircleHelp as CircleHelpIcon,
  CirclePause as CirclePauseIcon,
  CirclePlus as CirclePlusIcon,
  CircleSlash as CircleSlashIcon,
  CircleUser as CircleUserIcon,
  CircleX as CircleXIcon,
  Clipboard as ClipboardIcon,
  ClipboardCheck as ClipboardCheckIcon,
  ClipboardList as ClipboardListIcon,
  ClipboardPaste as ClipboardPasteIcon,
  Clock as ClockIcon,
  Cloud as CloudIcon,
  CloudUpload as CloudUploadIcon,
  Code as CodeIcon,
  Coins as CoinsIcon,
  Columns3 as Columns3Icon,
  Container as ContainerIcon,
  Copy as CopyIcon,
  CopyCheck as CopyCheckIcon,
  CornerDownLeft as CornerDownLeftIcon,
  CreditCard as CreditCardIcon,
  Database as DatabaseIcon,
  DollarSign as DollarSignIcon,
  Download as DownloadIcon,
  Ellipsis as EllipsisIcon,
  EllipsisVertical as EllipsisVerticalIcon,
  ExternalLink as ExternalLinkIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Factory as FactoryIcon,
  File as FileIcon,
  FileChartColumn as FileChartColumnIcon,
  FileCheck as FileCheckIcon,
  FileCheck2 as FileCheck2Icon,
  FileDown as FileDownIcon,
  FilePen as FilePenIcon,
  FilePlus as FilePlusIcon,
  FilePlus2 as FilePlus2Icon,
  FileSearch as FileSearchIcon,
  FileSpreadsheet as FileSpreadsheetIcon,
  FileText as FileTextIcon,
  FileUp as FileUpIcon,
  FileX as FileXIcon,
  Filter as FilterIcon,
  FilterX as FilterXIcon,
  Flag as FlagIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenIcon,
  Forklift as ForkliftIcon,
  Forward as ForwardIcon,
  Fuel as FuelIcon,
  Gauge as GaugeIcon,
  GitBranch as GitBranchIcon,
  Globe as GlobeIcon,
  GripVertical as GripVerticalIcon,
  Group as GroupIcon,
  Hand as HandIcon,
  HandCoins as HandCoinsIcon,
  Handshake as HandshakeIcon,
  HardDrive as HardDriveIcon,
  Headset as HeadsetIcon,
  History as HistoryIcon,
  Hourglass as HourglassIcon,
  House as HouseIcon,
  IdCard as IdCardIcon,
  Image as ImageIcon,
  Inbox as InboxIcon,
  Info as InfoIcon,
  Key as KeyIcon,
  KeyRound as KeyRoundIcon,
  Landmark as LandmarkIcon,
  Laptop as LaptopIcon,
  LayoutDashboard as LayoutDashboardIcon,
  LayoutGrid as LayoutGridIcon,
  Leaf as LeafIcon,
  LifeBuoy as LifeBuoyIcon,
  Link as LinkIcon,
  List as ListIcon,
  ListFilter as ListFilterIcon,
  Loader2 as Loader2Icon,
  Lock as LockIcon,
  LockOpen as LockOpenIcon,
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  Mail as MailIcon,
  Map as MapIcon,
  MapPin as MapPinIcon,
  Maximize as MaximizeIcon,
  Menu as MenuIcon,
  MessageCircle as MessageCircleIcon,
  MessageSquare as MessageSquareIcon,
  MessagesSquare as MessagesSquareIcon,
  Minimize as MinimizeIcon,
  Minus as MinusIcon,
  MinusCircle as MinusCircleIcon,
  Monitor as MonitorIcon,
  Moon as MoonIcon,
  OctagonAlert as OctagonAlertIcon,
  Package as PackageIcon,
  PackageCheck as PackageCheckIcon,
  PackagePlus as PackagePlusIcon,
  PackageSearch as PackageSearchIcon,
  PanelLeft as PanelLeftIcon,
  Paperclip as PaperclipIcon,
  Pencil as PencilIcon,
  Percent as PercentIcon,
  Phone as PhoneIcon,
  PiggyBank as PiggyBankIcon,
  Pin as PinIcon,
  Plane as PlaneIcon,
  Play as PlayIcon,
  Plug as PlugIcon,
  Plus as PlusIcon,
  Power as PowerIcon,
  Printer as PrinterIcon,
  QrCode as QrCodeIcon,
  Receipt as ReceiptIcon,
  ReceiptText as ReceiptTextIcon,
  Redo2 as Redo2Icon,
  RefreshCw as RefreshCwIcon,
  Reply as ReplyIcon,
  RotateCcw as RotateCcwIcon,
  RotateCw as RotateCwIcon,
  Route as RouteIcon,
  Save as SaveIcon,
  Scale as ScaleIcon,
  ScanBarcode as ScanBarcodeIcon,
  ScanLine as ScanLineIcon,
  Scissors as ScissorsIcon,
  Search as SearchIcon,
  SearchX as SearchXIcon,
  Send as SendIcon,
  Server as ServerIcon,
  ServerCrash as ServerCrashIcon,
  Settings as SettingsIcon,
  Share2 as Share2Icon,
  Shield as ShieldIcon,
  ShieldAlert as ShieldAlertIcon,
  ShieldCheck as ShieldCheckIcon,
  Ship as ShipIcon,
  ShoppingCart as ShoppingCartIcon,
  Siren as SirenIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  Smartphone as SmartphoneIcon,
  Sparkles as SparklesIcon,
  Split as SplitIcon,
  Sprout as SproutIcon,
  SquareCheck as SquareCheckIcon,
  SquareDashed as SquareDashedIcon,
  SquareKanban as SquareKanbanIcon,
  SquarePen as SquarePenIcon,
  Star as StarIcon,
  StickyNote as StickyNoteIcon,
  Store as StoreIcon,
  Sun as SunIcon,
  Table as TableIcon,
  Tablet as TabletIcon,
  Tag as TagIcon,
  Target as TargetIcon,
  ThumbsUp as ThumbsUpIcon,
  Ticket as TicketIcon,
  Timer as TimerIcon,
  Tractor as TractorIcon,
  Trash as TrashIcon,
  Trash2 as Trash2Icon,
  TrendingDown as TrendingDownIcon,
  TrendingUp as TrendingUpIcon,
  TriangleAlert as TriangleAlertIcon,
  Truck as TruckIcon,
  Undo2 as Undo2Icon,
  Ungroup as UngroupIcon,
  Unlink as UnlinkIcon,
  Upload as UploadIcon,
  User as UserIcon,
  UserCheck as UserCheckIcon,
  UserCog as UserCogIcon,
  UserMinus as UserMinusIcon,
  UserPlus as UserPlusIcon,
  UserRound as UserRoundIcon,
  Users as UsersIcon,
  UserX as UserXIcon,
  Wallet as WalletIcon,
  WandSparkles as WandSparklesIcon,
  Warehouse as WarehouseIcon,
  Wheat as WheatIcon,
  Wifi as WifiIcon,
  WifiOff as WifiOffIcon,
  Workflow as WorkflowIcon,
  Wrench as WrenchIcon,
  X as XIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
};
