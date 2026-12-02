CREATE UNIQUE INDEX one_active_alarm ON public."Alarms" USING btree (status) WHERE (status = 1);


