'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Crown, Medal, Trophy, ArrowUpLeft, LayoutGrid, Sparkles } from 'lucide-react';
import type { Department, PointTransaction, UserProfile } from '@/lib/hooks';
import { buildDepartmentLeaderboards, type RankedMember, type DepartmentLeaderboard } from '@/lib/leaderboard';

const SUMMARY = '__summary__';
const rankName = (rank: number) => rank === 1 ? 'المركز الأول' : rank === 2 ? 'المركز الثاني' : rank === 3 ? 'المركز الثالث' : `المركز ${rank}`;

function RecognitionCard({ entry, currentUserId }: { entry: RankedMember; currentUserId?: string }) {
  const { member, points, rank, tied } = entry;
  const isMe = member.id === currentUserId;
  const first = rank === 1;
  const name = member.displayName || member.name || 'عضو الفريق';
  return (
    <Link href={`/profile/member?id=${encodeURIComponent(member.id)}`}
      className={`recognition-card ${first ? 'recognition-gold col-span-2' : rank === 2 ? 'recognition-silver' : 'recognition-bronze'} ${isMe ? 'recognition-me' : ''}`}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold">{first ? <Crown aria-hidden="true" className="w-4 h-4" /> : <Medal aria-hidden="true" className="w-4 h-4" />}{rankName(rank)}{tied ? ' مشترك' : ''}</span>
        {isMe && <span className="rounded-full bg-[#00629B] px-2 py-0.5 text-xs font-bold text-white">أنت</span>}
      </div>
      <div className={`flex gap-2.5 ${first ? 'items-center' : 'flex-col items-start'}`}>
        <div aria-hidden="true" className={`recognition-avatar ${first ? 'h-12 w-12 text-xl' : 'h-10 w-10 text-base'}`}>{name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('')}</div>
        <div className="min-w-0 flex-1">
          <h4 className={`font-bold text-slate-900 break-words ${first ? 'text-lg' : 'text-sm'}`}>{name}</h4>
          <p className="text-xs text-slate-600 mt-1 break-words">{member.position || 'عضو الفريق'}</p>
        </div>
        {first && <ArrowUpLeft aria-hidden="true" className="w-4 h-4 shrink-0 opacity-50" />}
      </div>
      <div className="flex items-end justify-between gap-2 mt-3">
        <p className="text-xl font-extrabold tabular-nums">{points}<span className="mr-1 text-xs font-semibold">نقطة</span></p>
        {first && <span className="text-xs font-semibold">شكرًا لجهدك وتميزك</span>}
      </div>
    </Link>
  );
}

function DepartmentStandings({ group, summary, currentUserId, onSelect }: {
  group: DepartmentLeaderboard; summary: boolean; currentUserId?: string; onSelect: () => void;
}) {
  const winners = group.members.filter(member => member.rank <= 3);
  const rest = group.members.filter(member => member.rank > 3);
  return (
    <section className="space-y-3" aria-label={`ترتيب ${group.name}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><h3 className="font-bold text-sm text-slate-800 break-words">{group.name}</h3><p className="text-xs text-slate-500 mt-1">{group.members.length} من أعضاء الفريق في القائمة</p></div>
        {summary && <button type="button" onClick={onSelect} className="ui-text-link min-h-[44px] text-xs shrink-0">عرض الترتيب <ArrowUpLeft className="w-3.5 h-3.5" /></button>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {winners.map(entry => <RecognitionCard key={entry.member.id} entry={entry} currentUserId={currentUserId} />)}
      </div>
      {!summary && rest.length > 0 && <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
        {rest.map(entry => <Link key={entry.member.id} href={`/profile/member?id=${encodeURIComponent(entry.member.id)}`} className={`flex items-center gap-3 p-3 hover:bg-slate-50 ${entry.member.id === currentUserId ? 'bg-blue-50/70' : 'bg-white'}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600 shrink-0">{entry.rank}</span>
          <span className="min-w-0 flex-1 text-sm font-semibold text-slate-800 break-words">{entry.member.displayName || entry.member.name}{entry.member.id === currentUserId && <span className="mr-2 text-xs text-[#00629B]">أنت</span>}</span>
          <span className="shrink-0 text-sm font-bold text-[#00629B] tabular-nums">{entry.points} <span className="text-xs font-normal">نقطة</span></span>
        </Link>)}
      </div>}
    </section>
  );
}

export function Leaderboard({ users, points, departments, currentUserId }: {
  users: UserProfile[]; points: PointTransaction[]; departments: Department[]; currentUserId?: string;
}) {
  const [choice, setChoice] = useState(SUMMARY);
  const groups = useMemo(() => buildDepartmentLeaderboards(users, points, departments).filter(group => group.key !== '__general__' && group.name.trim() !== 'عام'), [users, points, departments]);
  const selected = groups.find(group => group.key === choice);
  const summary = choice === SUMMARY || !selected;
  const visible = summary ? groups.filter(group => group.members.length > 0) : [selected];
  return (
    <section className="ui-surface p-4 sm:p-6 space-y-5 min-w-0" dir="rtl" aria-labelledby="leaderboard-title">
      <header className="flex items-start gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 shrink-0"><Trophy className="w-5 h-5 text-amber-600" /></span>
        <div><h2 id="leaderboard-title" className="text-lg font-bold text-slate-900">لائحة المتصدرين</h2><p className="text-xs text-slate-600 mt-1 leading-relaxed">شكرًا لجهودكم مع الفريق. هذا مكان إنجازاتكم.</p></div>
      </header>
      <div role="group" aria-label="عرض ترتيب الأقسام" className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-1">
        <button type="button" aria-pressed={summary} onClick={() => setChoice(SUMMARY)} className={`inline-flex shrink-0 items-center gap-1.5 min-h-[44px] border-b-2 px-3 text-xs font-semibold transition-colors ${summary ? 'border-[#00629B] text-[#00629B]' : 'border-transparent text-slate-500 hover:text-slate-800'}`}><LayoutGrid className="h-3.5 w-3.5" />ملخص الأقسام</button>
        {groups.map(group => (
          <button key={group.key} type="button" aria-pressed={!summary && choice === group.key} onClick={() => setChoice(group.key)} className={`shrink-0 min-h-[44px] whitespace-nowrap border-b-2 px-3 text-xs font-semibold transition-colors ${!summary && choice === group.key ? 'border-[#00629B] text-[#00629B]' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {group.name}
          </button>
        ))}
      </div>
      {visible.length === 0 || (!summary && selected.members.length === 0) ? (
        <div className="ui-empty rounded-xl bg-slate-50 border border-dashed border-slate-200"><Sparkles className="w-8 h-8 text-amber-500" /><h3>بانتظار أولى النقاط</h3><p>عند تسجيل النقاط، تظهر هنا أسماء الأعضاء ومساهماتهم{summary ? ' في الأقسام' : ' في هذا القسم'}.</p></div>
      ) : <div className="space-y-6 divide-y divide-slate-100">{visible.map((group, index) => <div key={group.key} className={index ? 'pt-5' : ''}><DepartmentStandings group={group} summary={summary} currentUserId={currentUserId} onSelect={() => setChoice(group.key)} /></div>)}</div>}
    </section>
  );
}
