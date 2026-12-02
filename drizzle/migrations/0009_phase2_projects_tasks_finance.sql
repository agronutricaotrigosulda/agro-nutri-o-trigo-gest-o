ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS objective text, ADD COLUMN IF NOT EXISTS budget numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS start_date date, ADD COLUMN IF NOT EXISTS end_date date, ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'media';
ALTER TABLE public.resolutions ADD COLUMN IF NOT EXISTS matter text;
ALTER TABLE public.cash_movements ADD COLUMN IF NOT EXISTS voided_at timestamptz, ADD COLUMN IF NOT EXISTS void_reason text;

CREATE OR REPLACE FUNCTION public.can_manage_task(_task uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.tasks t WHERE t.id=_task AND (public.is_gestao(auth.uid()) OR (public.access_level_for(auth.uid()) IN ('rh','financas','marketing') AND t.scope='area' AND t.area=(SELECT a.area FROM public.user_access a WHERE a.user_id=auth.uid()))))
$$;

CREATE OR REPLACE FUNCTION public.edit_task(_id uuid, _title text, _due date, _priority text, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF coalesce(trim(_reason),'')='' THEN RAISE EXCEPTION 'Motivo obrigatório'; END IF;
 IF _priority NOT IN ('baixa','media','alta') THEN RAISE EXCEPTION 'Prioridade inválida'; END IF;
 IF NOT public.can_manage_task(_id) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
 UPDATE public.tasks SET title=_title, due_date=_due, priority=_priority WHERE id=_id;
 INSERT INTO public.audit_events(actor_id,action,target_id,details) VALUES(auth.uid(),'task_edit',_id,jsonb_build_object('reason',_reason,'title',_title,'due',_due,'priority',_priority));
END $$;

CREATE OR REPLACE FUNCTION public.delete_task(_id uuid, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _t jsonb;
BEGIN
 IF coalesce(trim(_reason),'')='' THEN RAISE EXCEPTION 'Motivo obrigatório'; END IF;
 IF NOT public.can_manage_task(_id) THEN RAISE EXCEPTION 'Sem permissão'; END IF;
 SELECT to_jsonb(t) INTO _t FROM public.tasks t WHERE id=_id;
 DELETE FROM public.tasks WHERE id=_id;
 INSERT INTO public.audit_events(actor_id,action,target_id,details) VALUES(auth.uid(),'task_delete',_id,jsonb_build_object('reason',_reason,'task',_t));
END $$;

CREATE OR REPLACE FUNCTION public.amend_cash_movement(_id uuid, _amount numeric, _category text, _description text, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _old jsonb;
BEGIN
 IF NOT public.area_access(auth.uid(),'financas') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
 IF coalesce(trim(_reason),'')='' THEN RAISE EXCEPTION 'Motivo obrigatório'; END IF;
 IF _amount IS NULL OR _amount<=0 THEN RAISE EXCEPTION 'Valor inválido'; END IF;
 SELECT to_jsonb(c) INTO _old FROM public.cash_movements c WHERE id=_id AND voided_at IS NULL FOR UPDATE;
 IF _old IS NULL THEN RAISE EXCEPTION 'Lançamento inexistente ou anulado'; END IF;
 UPDATE public.cash_movements SET amount=_amount, category=_category, description=_description WHERE id=_id;
 INSERT INTO public.audit_events(actor_id,action,target_id,details) VALUES(auth.uid(),'cash_amend',_id,jsonb_build_object('reason',_reason,'before',_old));
END $$;

CREATE OR REPLACE FUNCTION public.void_cash_movement(_id uuid, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.area_access(auth.uid(),'financas') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
 IF coalesce(trim(_reason),'')='' THEN RAISE EXCEPTION 'Motivo obrigatório'; END IF;
 UPDATE public.cash_movements SET voided_at=now(), void_reason=_reason WHERE id=_id AND voided_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Lançamento inexistente ou já anulado'; END IF;
 INSERT INTO public.audit_events(actor_id,action,target_id,details) VALUES(auth.uid(),'cash_void',_id,jsonb_build_object('reason',_reason));
END $$;

REVOKE ALL ON FUNCTION public.can_manage_task(uuid), public.edit_task(uuid,text,date,text,text), public.delete_task(uuid,text), public.amend_cash_movement(uuid,numeric,text,text,text), public.void_cash_movement(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_task(uuid), public.edit_task(uuid,text,date,text,text), public.delete_task(uuid,text), public.amend_cash_movement(uuid,numeric,text,text,text), public.void_cash_movement(uuid,text) TO authenticated;