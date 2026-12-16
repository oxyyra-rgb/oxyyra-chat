"use client";
import {useMemo} from "react";
import {createClient} from "../lib/supabase/client";
import SetupSelector,{type SetupState} from "./setup-selector";
export default function AiSetupSelector(props:{beforeChange?:()=>boolean;onChanged?:(state:SetupState)=>void;onExternalChanged?:(state:SetupState)=>void;disabled?:boolean;compact?:boolean;composer?:boolean}){
 const client=useMemo(()=>createClient(),[]);
 return <SetupSelector client={client} {...props}/>;
}
