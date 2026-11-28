import pandas as pd, json, sys
x=pd.ExcelFile(sys.argv[1]); out=sys.argv[2]
def recs(df, cols):
    df=df[cols].copy()
    for c in df.columns:
        if str(df[c].dtype).startswith('datetime'): df[c]=df[c].dt.strftime('%Y-%m-%dT%H:%M:%S')
    df=df.astype(object).where(pd.notna(df),None)
    return df.to_dict('records')
ev=x.parse('Event'); T=x.parse('Targets'); B=x.parse('Brands'); C=x.parse('Sponsor contacts'); CA=x.parse('Sponsor campaigns')
I=x.parse('Sponsor interactions'); Q=x.parse('Brand qualification'); O=x.parse('Partner opportunities'); H=x.parse('Opportunity history'); A=x.parse('Sponsor activations')
raw={'interactions':len(I),'qualification':len(Q),'opp_history':len(H)}
I=I.drop_duplicates('interaction_id'); Q=Q.drop_duplicates('history_id'); H=H.drop_duplicates('history_id')
d={
 'meta':{'event':recs(ev,list(ev.columns))[0],'raw_rows':raw,'dedup_rows':{'interactions':len(I),'qualification':len(Q),'opp_history':len(H)},
   'notes':'CampusFest 2025 synthetic dataset. Exact duplicate IDs removed. confirmed_value_inr is not cash received. No bank receipt, invoice, cost, loss-reason, contact-quality, MOU or payment fields exist.'},
 'targets':recs(T,list(T.columns)),
 'brands':recs(B,['brand_id','brand_name','industry','owner_id','owner_name','created_at']),
 'contacts':recs(C,['contact_id','contact_name','job_title','brand_id','created_at']),
 'campaigns':recs(CA,['sponsor_campaign_id','campaign_name','channel','objective','audience','owner_id','owner_name','planned_start_at','planned_end_at']),
 'interactions':recs(I,['interaction_id','attempt_id','origin_interaction_id','brand_id','contact_id','sponsor_campaign_id','owner_id','channel','event_type','outcome','occurred_at']),
 'qualification':recs(Q,['history_id','brand_id','qualification_status','reason','sponsor_campaign_id','effective_at']),
 'opportunities':recs(O,['opportunity_id','opportunity_name','brand_id','primary_contact_id','sponsor_campaign_id','support_type','created_at']),
 'opp_history':recs(H,['history_id','opportunity_id','brand_id','stage','proposed_value_inr','confirmed_value_inr','owner_id','owner_name','effective_at']),
 'activations':recs(A,['activation_id','brand_id','opportunity_id','attendee_campaign_name','linked_at']),
}
json.dump(d,open(out,'w'),separators=(',',':'))
print({k:len(v) for k,v in d.items() if isinstance(v,list)})
