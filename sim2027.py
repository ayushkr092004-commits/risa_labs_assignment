import json, random, datetime as dt, sys
random.seed(2027)
src=json.load(open(sys.argv[1])); out=sys.argv[2]
D=lambda s: dt.date.fromisoformat(s)
W0=D('2026-12-14'); ASOF=D('2027-01-31'); CUT=D('2027-03-11')
def wk(n): # week -13 start = W0
    return W0+dt.timedelta(days=7*(n+13))
owners={'E1':['Riya Kapoor','Kabir Shah'],'E2':['Arjun Mehta','Sana Qureshi','Meera Iyer','Dev Malhotra'],'E3':['Sana Qureshi','Dev Malhotra'],'E4':['Nisha Rao','Ishita Bansal'],'E5':['Kabir Shah','Ishita Bansal'],'E6':['Meera Iyer']}
engines=[
 dict(id='E1',name='Renewal-first Hot engine',bet_rank=1,owner='Riya Kapoor',budget_inr=15000,spent_inr=9000,status='Live',start_week=-13,end_week=-6,target_cash_inr=1178000,threshold='Scale: >=50% of Hot leads met and >=5 signed by W-9. Change: <30% met by W-11. Stop: 3 no-shows from one lead -> nurture.'),
 dict(id='E2',name='PSU Delhi desk',bet_rank=2,owner='Arjun Mehta',budget_inr=30000,spent_inr=17500,status='Live',start_week=-13,end_week=-4,target_cash_inr=1058000,threshold='Scale: >=3 PSUs at GM-approved by W-7. Change: <8 meetings by W-10 -> route via alumni, cut ask to 1-1.5L. Stop: no approval movement 21 days after W-6.'),
 dict(id='E3',name='Bank & BFSI desk',bet_rank=2,owner='Sana Qureshi',budget_inr=15000,spent_inr=8200,status='Live',start_week=-13,end_week=-4,target_cash_inr=689000,threshold='Same as PSU desk; scale when win rate >=45%.'),
 dict(id='E4',name='Alumni sponsor network',bet_rank=3,owner='Nisha Rao',budget_inr=60000,spent_inr=52000,status='Live',start_week=-13,end_week=-5,target_cash_inr=1102000,threshold='Scale: intro->meeting >=50% -> 2nd meetup. Change: <3 intros/week. Stop: event cost >10% of cash sourced.'),
 dict(id='E5',name='Warm consumer packages',bet_rank=5,owner='Kabir Shah',budget_inr=15000,spent_inr=6000,status='Live',start_week=-12,end_week=-4,target_cash_inr=750000,threshold='Scale: win rate >=60%. Change: >=3 deals of a sector stuck >14 days -> standard package/price. Stop: 3 losses at one price point.'),
 dict(id='E6',name='Cold email (capped)',bet_rank=6,owner='Meera Iyer',budget_inr=5000,spent_inr=3000,status='Live',start_week=-13,end_week=-6,target_cash_inr=108000,threshold='Cap at 10% of team effort. Stop if 0 wins after 4 weeks with >=10 proposals.'),
]
B={b['brand_id']:b for b in src['brands']}
# latest opp state 2025
hist={}
for h in sorted(src['opp_history'],key=lambda r:r['effective_at']): hist[h['opportunity_id']]=h
conf=[h for h in hist.values() if h['stage']=='partner_confirmed']
unfin=[h for h in hist.values() if h['stage'] in ('negotiating','proposal_sent')]
recs=[]
def add(**k): recs.append(k)
sid=[0]
def nid(): sid[0]+=1; return 'S%03d'%sid[0]
for h in conf:
    b=B[h['brand_id']]; add(id=nid(),name=b['brand_name'],engine='E1',segment='Hot-renewal',sector=b['industry'],source='Renewal',lead_tier='Hot',ask=int(round(h['proposed_value_inr']*1.1/5000)*5000),ref2025=h['opportunity_id'])
for h in unfin:
    b=B[h['brand_id']]; add(id=nid(),name=b['brand_name'],engine='E1',segment='Hot-unfinished',sector=b['industry'],source='Renewal',lead_tier='Hot',ask=int(h['proposed_value_inr']*0.85//5000*5000),ref2025=h['opportunity_id'])
psu_types=[('Power','Maharatna'),('Oil & Gas','Maharatna'),('Power','Navratna'),('Infrastructure','Navratna'),('Logistics','Navratna'),('Heavy Engg','Maharatna'),('Finance (power)','Navratna'),('Energy','Miniratna'),('Mining','Maharatna'),('Construction','Navratna')]
for i in range(40):
    t=psu_types[i%10]; add(id=nid(),name=f'PSU {t[0]} {t[1]} {chr(65+i//10)}{i%10+1}',engine='E2',segment='PSU',sector='PSU',sub_sector=t[0],source=random.choice(['Cold outbound','Alumni','Warm intro']) if i%3 else 'Cold outbound',lead_tier='Mild' if i%4 else 'Hot',ask=random.choice([200000,250000,300000,300000,350000,400000,500000]))
bank_types=['Public sector bank','Public sector bank','Private bank','Small finance bank','Fintech / UPI app','Insurer','NBFC (education loans)']
for i in range(25):
    t=bank_types[i%7]; add(id=nid(),name=f'{t} {chr(65+i//7)}{i%7+1}',engine='E3',segment='Banks & BFSI',sector='Bank & BFSI',sub_sector=t,source=random.choice(['Cold outbound','Alumni','Warm intro']),lead_tier='Mild' if i%3 else 'Hot',ask=random.choice([150000,200000,250000,250000,300000,400000]))
alum_sect=['EdTech','Consulting','SaaS','Consumer products','Mobility','Media','Food and beverage','Real estate']
for i in range(60):
    s=alum_sect[i%8]; add(id=nid(),name=f'{s} co. (alumni) {i+1:02d}',engine='E4',segment='Alumni intros',sector=s,source='Alumni',lead_tier='Hot' if i%3==0 else 'Mild',ask=random.choice([60000,80000,100000,100000,120000,150000]))
# consumer: 70 mild 2025 brands + 80 new
mild=[b for b in src['brands'] if b['brand_id'] not in {h['brand_id'] for h in hist.values()}][:70]
for b in mild: add(id=nid(),name=b['brand_name'],engine='E5',segment='Youth consumer',sector=b['industry'],source=random.choice(['Inbound','Warm intro','Warm intro']),lead_tier='Mild',ask=random.choice([50000,80000,80000,120000]))
cons=['Food and beverage','Personal care','Consumer products','Mobility','Media','Education']
for i in range(80): s=cons[i%6]; add(id=nid(),name=f'New {s} brand {i+1:02d}',engine='E5',segment='Youth consumer',sector=s,source=random.choice(['Inbound','Warm intro','Cold outbound']),lead_tier='Mild' if i%2 else 'Cold',ask=random.choice([50000,80000,80000,120000]))
for i in range(200): s=cons[i%6]; add(id=nid(),name=f'Cold {s} prospect {i+1:03d}',engine='E6',segment='Cold new',sector=s,source='Cold outbound',lead_tier='Cold',ask=60000)
# progression probabilities (from touched) and timing (days)
P={'Hot-renewal':(1.0,.92,.80,.70,.50,.42),'Hot-unfinished':(1.0,.86,.64,.57,.29,.21),'PSU':(.95,.70,.50,.42,.10,.05),'Banks & BFSI':(.92,.68,.48,.40,.20,.16),
   'Alumni intros':(.75,.80,.62,.48,.26,.20),'Youth consumer':(.62,.40,.28,.22,.10,.07),'Cold new':(.80,.16,.05,.03,.006,0)}
GAP={'PSU':(8,9,30,10,25),'Banks & BFSI':(6,6,13,4,6),'default':(4,5,7,3,5)}  # touch->meet, meet->proposal, prop->commit, commit->mou, invoice->payment
START={'E1':-13,'E2':-13,'E3':-13,'E4':-12,'E5':-12,'E6':-13}
SPAN={'E1':2,'E2':4,'E3':3,'E4':4,'E5':5,'E6':7}
def d(x): return x.isoformat() if x else None
from collections import defaultdict
byseg=defaultdict(list)
for r in recs: byseg[r['segment']].append(r)
for seg,rs in byseg.items():
    pt,pc,pm,pp,pcm,pw=P[seg]; n=len(rs); random.shuffle(rs)
    g=GAP.get(seg,GAP['default'])
    ntouch=round(n*pt); nconn=round(ntouch*pc); nmeet=round(ntouch*pm); nprop=round(ntouch*pp); ncom=round(ntouch*pcm); nwon=round(ntouch*pw)
    for i,r in enumerate(rs):
        e=r['engine']; own=owners[e]; r['owner']=own[i%len(own)]
        r['channel']={'E1':'Call','E2':'Office visit','E3':'Office visit','E4':'Call','E5':'Email','E6':'Email'}[e] if i%3 else {'E1':'Email','E2':'Email','E3':'Call','E4':'LinkedIn','E5':'WhatsApp','E6':'LinkedIn'}[e]
        r['alumni_link']= (r['source']=='Alumni') or (seg in ('PSU','Banks & BFSI') and i%5==0)
        r['support_type']='in_kind' if (seg=='Youth consumer' and i%9==0) or (seg=='Hot-renewal' and i%11==0) else 'cash'
        r['cash_share']=0.0 if r['support_type']=='in_kind' else 1.0
        if i>=ntouch:
            r.update(disposition='Not attempted',quality=None,status='New',first_touch=None); continue
        ft=wk(START[e])+dt.timedelta(days=random.randint(0,7*SPAN[e]-1))
        if ft>ASOF: ft=ASOF-dt.timedelta(days=random.randint(1,6))
        r['first_touch']=d(ft); last=ft
        conn=i<nconn
        if not conn:
            r['disposition']=random.choice(['No response','No response','No response','Wrong contact or bounced']) if seg!='Cold new' or i%15 else 'Do not contact'
            r['status']='Do not contact' if r['disposition']=='Do not contact' else 'Attempting'; r['quality']=None; r['last_touch']=d(ft+dt.timedelta(days=random.randint(3,12))); continue
        steps=[('meeting_date',i<nmeet,g[0]),('proposal_date',i<nprop,g[1]),('committed_date',i<ncom,g[2]),('mou_date',i<nwon,g[3])]
        cur=ft; reached='Connected'
        for k,ok,gap in steps:
            if not ok: break
            nxt=cur+dt.timedelta(days=gap+random.randint(-2,4))
            if nxt>ASOF: break
            r[k]=d(nxt); cur=nxt; reached=k
        r['last_touch']=d(min(ASOF,cur+dt.timedelta(days=random.randint(0,5))))
        r['stage_since']=d(cur)
        st={'Connected':'Connected','meeting_date':'Meeting held','proposal_date':'Proposal sent','committed_date':'Committed','mou_date':'Won'}[reached]
        if st=='Proposal sent' and i%3==0 and seg not in ('PSU',): st='Negotiating'
        if st in ('Connected',) and i%4==0: st='Lost' if seg!='PSU' else 'Deferred to next year'
        if seg=='PSU' and st=='Proposal sent' and i%6==1: st='Deferred to next year'
        r['status']=st
        r['disposition']={'Connected':random.choice(['Connected: call back later','Connected: interested']),'Lost':'Connected: not interested','Deferred to next year':'Connected: call back later'}.get(st,'Meeting held' if st!='Connected' else 'Connected: interested')
        if st in ('Connected',) and 'meeting_date' not in r and i%2: r['disposition']='Meeting booked'
        # quality
        if seg in ('Hot-renewal','Alumni intros'): q='A' if i%3 else 'B'
        elif seg in ('PSU','Banks & BFSI'): q=random.choice(['B','C','C','A']) if st not in ('Won','Committed') else random.choice(['A','B'])
        else: q=random.choice(['A','B','B','C','D'])
        if st in ('Won','Committed'): q='A' if q in ('C','D') else q
        r['quality']=q
        # MOU / payment
        r['adv_pct']=0 if seg=='PSU' and i%2 else (100 if r['ask']<=80000 else 50)
        r['payment_mode']='PO-linked after invoice' if seg=='PSU' else random.choice(['NEFT','NEFT','Cheque'])
        if st=='Committed': r['mou_status']=random.choice(['Draft sent','Sponsor legal review','Redlines open','Signed by sponsor'])
        elif st=='Won':
            r['mou_status']='PO or work order issued' if seg=='PSU' else 'Executed by both'
            if r['cash_share']>0:
                inv=cur+dt.timedelta(days=random.choice([1,2,2,3,6]))
                if inv<=ASOF:
                    r['invoiced_date']=d(inv); r['invoice_inr']=r['ask']
                    first=round(r['ask']*(r['adv_pct'] or 100)/100)
                    r['due_date']=d(inv+dt.timedelta(days=g[4] if r['adv_pct'] else 45))
                    pay=inv+dt.timedelta(days=g[4]+random.randint(-3,9))
                    if pay<=ASOF and r['adv_pct']>0 and i%7!=3:
                        r['received_inr']=first; r['received_date']=d(pay)
                    if r['adv_pct']==50: r['balance_due_date']='2027-03-04'
        elif st in ('Proposal sent','Negotiating'): r['mou_status']='Not started'
        else: r['mou_status']=None
for r in recs:
    r.setdefault('quality',None); r.setdefault('mou_status',None)
    if 'adv_pct' not in r: r['adv_pct']=None; r['payment_mode']=None
    rec=r.get('received_inr',0) or 0; inv=r.get('invoice_inr',0) or 0
    if not inv: ps='Not invoiced'
    elif rec>=inv: ps='Paid in full'
    elif rec>0: ps='Part paid'
    elif r.get('due_date') and D(r['due_date'])<ASOF: ps='Overdue'
    elif r.get('due_date') and D(r['due_date'])<=ASOF+dt.timedelta(days=3): ps='Due'
    else: ps='Invoiced, not due'
    r['payment_status']=ps
    r.setdefault('received_inr',0); r.setdefault('received_date',None)
    for k in ['meeting_date','proposal_date','committed_date','mou_date','invoiced_date','invoice_inr','due_date','balance_due_date','stage_since','last_touch','sub_sector','ref2025']: r.setdefault(k,None)
    r['next_action']={'Proposal sent':'Follow up on proposal / approval note','Negotiating':'Close terms; send MOU draft','Committed':'Chase MOU signature','Won':'Raise invoice / collect payment' if ps in ('Not invoiced','Overdue','Due') else 'Deliver branding assets','Connected':'Book meeting','Attempting':'Second touch','New':'First touch','Meeting held':'Send proposal'}.get(r['status'],'')
weeks=[]
plan=[(-13,'14-20 Dec','Renewal mailers + calls to all 38 Hot leads; PSU letters dispatched',120,8,6,0.0,0.0),(-12,'21-27 Dec','PSU & bank office visits round 1; alumni regional mail',90,12,8,1.2,0.0),(-11,'28 Dec-3 Jan','Holiday week: alumni calls, LinkedIn, proposal drafting',50,8,10,3.7,0.5),(-10,'4-10 Jan','Delhi alumni meetup; office visits round 2',80,16,14,7.4,2.0),(-9,'11-17 Jan','PSU approval-note follow-ups; tier FOMO update #1',60,16,15,12.3,4.4),(-8,'18-24 Jan','Bank pitches; alumni match announced',45,16,15,18.4,7.8),(-7,'25-31 Jan','Gate 1: scale / fix / stop review per campaign',30,14,15,25.2,12.2),(-6,'1-7 Feb','Invoices for every signed deal within 48 h',20,12,14,32.6,17.6),(-5,'8-14 Feb','Tier FOMO update #2',10,10,12,40.0,23.9),(-4,'15-21 Feb','Gate 2: last new proposals; close-only mode after this',8,8,10,46.7,30.8),(-3,'22-28 Feb','Collections sprint starts: daily inflow tracking',0,6,8,52.9,37.6),(-2,'1-7 Mar','Daily cash calls; branding asset sign-off',0,4,4,57.8,44.0),(-1,'8-11 Mar','Final collections; cash cutoff 11 Mar',0,0,0,61.5,48.9)]
for w,lab,f,t,m,p,s,c in plan:
    st=wk(w); en=min(st+dt.timedelta(days=6),CUT)
    weeks.append(dict(week=w,label=lab,start=d(st),end=d(en),focus=f,plan_touches=t,plan_meetings=m,plan_proposals=p,plan_signed_cum_inr=int(s*1e5),plan_cash_cum_inr=int(c*1e5)))
tiers=[dict(tier='Title',price_inr=2000000,slots=1),dict(tier='Powered by',price_inr=1000000,slots=1),dict(tier='Platinum',price_inr=500000,slots=3),dict(tier='Gold',price_inr=300000,slots=5),dict(tier='Silver',price_inr=150000,slots=10),dict(tier='Category partner',price_inr=100000,slots=20),dict(tier='Associate',price_inr=50000,slots=40)]
for r in recs:
    a=r['ask']; r['tier']=next(t['tier'] for t in tiers if a>=t['price_inr']*0.9) if a>=45000 else 'Associate'
model=dict(base_cash_inr=4885042,stretch_cash_inr=8594362,base_signed_inr=6147750,segments=[
 dict(segment='Hot-renewal',leads=24,p_conv=.9,p_prop=.85,p_sign=.6,avg_deal=100000,p_collect=.85),dict(segment='Hot-unfinished',leads=14,p_conv=.9,p_prop=.8,p_sign=.4,avg_deal=75000,p_collect=.8),
 dict(segment='PSU',leads=40,p_conv=.6,p_prop=.7,p_sign=.3,avg_deal=300000,p_collect=.7),dict(segment='Banks & BFSI',leads=25,p_conv=.6,p_prop=.7,p_sign=.35,avg_deal=250000,p_collect=.75),
 dict(segment='Alumni intros',leads=60,p_conv=.8,p_prop=.6,p_sign=.45,avg_deal=100000,p_collect=.85),dict(segment='Youth consumer',leads=150,p_conv=.35,p_prop=.6,p_sign=.35,avg_deal=80000,p_collect=.85),dict(segment='Cold new',leads=200,p_conv=.15,p_prop=.5,p_sign=.15,avg_deal=60000,p_collect=.8)],
 stage_probability={'New':.01,'Attempting':.02,'Connected':.04,'Meeting held':.08,'Proposal sent':.2,'Negotiating':.4,'Committed':.75,'Won':.95,'Lost':0,'Deferred to next year':0,'Do not contact':0},
 psu_time_factor=0.6,
 note='Stage probability = chance of closing AND paying before the 11 Mar cutoff from this stage, given ~6 weeks left; PSU deals before Committed are further multiplied by 0.6 for approval/PO time.',
 quality_multiplier={'A':1.2,'B':1.0,'C':.6,'D':0})
sim=dict(meta=dict(label='Delhi Fest 2027 (SIMULATED)',as_of='2027-01-31',festival='2027-03-12',cash_cutoff='2027-03-11',outreach_start='2026-12-14',
  note='Simulated mid-campaign snapshot at Gate 1 (end of week -7). Organisation names for PSUs, banks and alumni companies are anonymised placeholders, not real organisations. Renewal and consumer names reuse fictional 2025 dataset brands.'),
  engines=engines,sponsors=recs,weeks=weeks,tiers=tiers,model=model,budget_total_inr=145000)
json.dump(sim,open(out,'w'),separators=(',',':'))
# summary
from collections import Counter
S=lambda f: sum(f(r) for r in recs)
print('records',len(recs))
print('status',Counter(r['status'] for r in recs))
for e in ['E1','E2','E3','E4','E5','E6']:
    rs=[r for r in recs if r['engine']==e]; won=[r for r in rs if r['status']=='Won']
    print(e,len(rs),'touched',sum(1 for r in rs if r['first_touch']),'won',len(won),'signed',sum(r['ask'] for r in won),'cash',sum(r['received_inr'] for r in rs),'committed',sum(1 for r in rs if r['status']=='Committed'))
print('signed total',S(lambda r:r['ask'] if r['status']=='Won' else 0),'cash',S(lambda r:r['received_inr']))
print('payment',Counter(r['payment_status'] for r in recs))
