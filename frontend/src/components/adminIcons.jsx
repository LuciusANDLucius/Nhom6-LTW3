import React from 'react';
import {
  AirplaneTilt,
  Armchair,
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowSquareOut,
  Buildings,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ChartPieSlice,
  Check,
  CheckCircle,
  ClockCountdown,
  Eye,
  FileText,
  HouseLine,
  LockSimple,
  LockSimpleOpen,
  MagnifyingGlass,
  PauseCircle,
  PencilSimple,
  PlayCircle,
  PlusCircle,
  Prohibit,
  SealPercent,
  ShieldCheck,
  SignOut,
  SlidersHorizontal,
  Sparkle,
  Ticket,
  Trash,
  UserCheck,
  UserMinus,
  UsersThree,
  Wallet,
  WarningCircle,
  X,
} from '@phosphor-icons/react';

const duotone =
  (Icon) =>
  ({ className = 'h-4 w-4', weight = 'duotone', ...props }) =>
    <Icon className={className} weight={weight} {...props} />;

const bold =
  (Icon) =>
  ({ className = 'h-4 w-4', weight = 'bold', ...props }) =>
    <Icon className={className} weight={weight} {...props} />;

export const IconDashboard = duotone(ChartPieSlice);
export const IconPlane = duotone(AirplaneTilt);
export const IconSeat = duotone(Armchair);
export const IconTicket = duotone(Ticket);
export const IconVoucher = duotone(SealPercent);
export const IconUsers = duotone(UsersThree);
export const IconUserCheck = duotone(UserCheck);
export const IconUserX = duotone(UserMinus);
export const IconMoney = duotone(Wallet);
export const IconRefresh = bold(ArrowsClockwise);
export const IconSearch = duotone(MagnifyingGlass);
export const IconBuilding = duotone(Buildings);
export const IconLogout = duotone(SignOut);
export const IconHome = duotone(HouseLine);
export const IconPlus = duotone(PlusCircle);
export const IconEye = duotone(Eye);
export const IconSliders = duotone(SlidersHorizontal);
export const IconCheckCircle = duotone(CheckCircle);
export const IconCheck = bold(Check);
export const IconAlert = duotone(WarningCircle);
export const IconClock = duotone(ClockCountdown);
export const IconEdit = duotone(PencilSimple);
export const IconTrash = duotone(Trash);
export const IconLock = duotone(LockSimple);
export const IconUnlock = duotone(LockSimpleOpen);
export const IconPause = duotone(PauseCircle);
export const IconPlay = duotone(PlayCircle);
export const IconCancel = duotone(Prohibit);
export const IconRefund = bold(ArrowCounterClockwise);
export const IconExternal = bold(ArrowSquareOut);
export const IconChevronLeft = bold(CaretLeft);
export const IconChevronRight = bold(CaretRight);
export const IconShield = duotone(ShieldCheck);
export const IconSparkles = duotone(Sparkle);
export const IconCalendar = duotone(CalendarBlank);
export const IconFile = duotone(FileText);
export const IconClose = bold(X);
