CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,role public.app_role NOT NULL,UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_role ON public.user_roles FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM public,anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE TABLE public.cms_records(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL,slug text NOT NULL,title text NOT NULL,body text NOT NULL DEFAULT '',image text NOT NULL DEFAULT '',category text NOT NULL DEFAULT '',amount numeric,details text NOT NULL DEFAULT '',position integer NOT NULL DEFAULT 0,published boolean NOT NULL DEFAULT true,parent_id uuid REFERENCES public.cms_records(id) ON DELETE CASCADE,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(kind,slug));
GRANT SELECT ON public.cms_records TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.cms_records TO authenticated; GRANT ALL ON public.cms_records TO service_role;
ALTER TABLE public.cms_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_content ON public.cms_records FOR SELECT TO anon,authenticated USING(published);
CREATE POLICY admin_content ON public.cms_records FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE INDEX cms_kind_position ON public.cms_records(kind,position); CREATE INDEX cms_parent ON public.cms_records(parent_id);
CREATE TABLE public.contact_enquiries(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,mobile text NOT NULL,email text NOT NULL,subject text NOT NULL,message text NOT NULL,status text NOT NULL DEFAULT 'unread',created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,UPDATE,DELETE ON public.contact_enquiries TO authenticated; GRANT ALL ON public.contact_enquiries TO service_role;
ALTER TABLE public.contact_enquiries ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_enquiries ON public.contact_enquiries FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE INDEX enquiries_created ON public.contact_enquiries(created_at);
CREATE TABLE public.enquiry_rate_limits(key text PRIMARY KEY,last_sent timestamptz NOT NULL DEFAULT now()); GRANT ALL ON public.enquiry_rate_limits TO service_role; ALTER TABLE public.enquiry_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.check_enquiry_rate(_key text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE allowed boolean; BEGIN INSERT INTO public.enquiry_rate_limits(key,last_sent) VALUES(_key,now()) ON CONFLICT(key) DO UPDATE SET last_sent=now() WHERE enquiry_rate_limits.last_sent < now()-interval '2 minutes' RETURNING true INTO allowed; RETURN coalesce(allowed,false); END $$; REVOKE EXECUTE ON FUNCTION public.check_enquiry_rate(text) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.check_enquiry_rate(text) TO service_role;
CREATE FUNCTION public.update_cms_timestamp() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER cms_updated BEFORE UPDATE ON public.cms_records FOR EACH ROW EXECUTE FUNCTION public.update_cms_timestamp();
INSERT INTO public.cms_records(kind,slug,title,body,category,amount,details,position) VALUES
('page','hero','Shree Patidar Seva Samaj','Rooted in heritage. United in service.','',null,'A home away from home. A community for generations.',0),
('page','welcome','Together, we build a stronger community.','Since 1964, Shree Patidar Seva Samaj has brought the Patidar community together through service, compassion and a shared sense of belonging. From a welcoming place to stay to opportunities for the next generation, our purpose has always been people.','',null,'',0),
('page','history','A legacy of service since 1964','Established in Mumbai in 1964, the trust began by purchasing the seventh floor of Navyug Nivas at Lamington Road, opposite Minerva Theatre, followed by the fourth floor, to provide accommodation for visitors from outstation. In 1989, the trust extended its lodging facilities to Nathdwara. With the support of donors and social workers, a five-storey building was constructed near Borivali National Park in 2004, providing lodging, temporary stays for tourists, students, business visitors and patients, and a function hall with a kitchen.','',null,'',0),
('page','mission','Service that brings us together','To support the welfare and progress of society through affordable temporary accommodation, education, medical assistance, cultural activities and relief for people in need.','',null,'',0),
('page','vision','A connected, caring community','A community where heritage is cherished, opportunities are shared, and every generation has the support to thrive.','',null,'',0),
('service','accommodation','A welcoming place to stay','Temporary accommodation for visitors, students, business travellers and those visiting for medical care.','',null,'',0),
('service','education','Empowering the next generation','Scholarships and educational assistance to help students from families in need pursue their studies.','',null,'',1),
('service','culture','Keeping our traditions alive','Navratri Garba, community gatherings and cultural celebrations that connect generations.','',null,'',2),
('service','welfare','Care beyond our community','Medical initiatives, assistance for people in need and support during natural calamities.','',null,'',3),
('tariff','lonavala-0','Monday to Thursday','Lonavala · Accommodation for 2 guests','Members',1600,'Extra person: ₹600 + 12% GST',0),
('tariff','lonavala-1','Saturday, Sunday & holidays','Lonavala · Accommodation for 2 guests','Members',2100,'Extra person: ₹600 + 12% GST',1),
('tariff','lonavala-2','Monday to Thursday','Lonavala · Accommodation for 2 guests','Non-members',2500,'Extra person: ₹800 + 12% GST',2),
('tariff','lonavala-3','Saturday, Sunday & holidays','Lonavala · Accommodation for 2 guests','Non-members',3000,'Extra person: ₹800 + 12% GST',3),
('page','tariff-notes','Please note','Rates are per night, include GST and breakfast. Extra-person charges apply to children above 5 years. Check-in: 12 noon. Check-out: 10 am. Cancellation charges: 40% + 12% GST on room charges. Friday rates and current availability must be confirmed with the office. Rates preserved from the existing website; contact the office to confirm current charges.','',null,'',0);
CREATE POLICY media_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='samaj-media' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY media_admin_update ON storage.objects FOR UPDATE TO authenticated USING(bucket_id='samaj-media' AND public.has_role(auth.uid(),'admin')) WITH CHECK(bucket_id='samaj-media' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY media_admin_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='samaj-media' AND public.has_role(auth.uid(),'admin'));
CREATE POLICY media_public_read ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='samaj-media');