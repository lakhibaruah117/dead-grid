Shader "DG/Thing"
{
    Properties { _Base ("Picture", 2D) = "white" {} _Bump ("Relief", 2D) = "bump" {} _Tint ("Tint", Color) = (1,1,1,1) _Cut ("Cut", Float) = 0 _Rough ("Rough", Float) = .8 _Metal ("Metal", Float) = 0 _HasB ("Has relief", Float) = 0 _VC ("Corner colours", Float) = 0 _Snow ("Snow", Float) = 0 _Cull ("Cull", Float) = 2 }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Opaque" "Queue" = "Geometry" }
        HLSLINCLUDE
        #pragma target 3.5
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
        #include "DG.hlsl"
        CBUFFER_START(UnityPerMaterial) float4 _Tint; float _Cut, _Rough, _Metal, _HasB, _VC, _Snow, _Cull; CBUFFER_END
        TEXTURE2D(_Base); SAMPLER(sampler_Base); TEXTURE2D(_Bump); SAMPLER(sampler_Bump);
        struct AIn { float4 v : POSITION; float3 n : NORMAL; float2 uv : TEXCOORD0; float4 c : COLOR; };
        struct VOut { float4 cs : SV_POSITION; float3 pos : TEXCOORD0; float3 n : TEXCOORD1; float2 uv : TEXCOORD2; half4 c : COLOR; };
        VOut Common1(AIn i) { VOut o = (VOut)0; o.pos = TransformObjectToWorld(i.v.xyz); o.n = TransformObjectToWorldNormal(i.n); o.uv = i.uv; o.c = lerp(half4(1, 1, 1, 1), i.c, _VC); o.cs = TransformWorldToHClip(o.pos); return o; }
        ENDHLSL
        Pass
        {
            Name "Forward" Tags { "LightMode" = "UniversalForward" } Cull [_Cull]
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile _ _ADDITIONAL_LIGHTS
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            VOut V(AIn i) { return Common1(i); }
            half4 P(VOut i, bool front : SV_IsFrontFace) : SV_Target
            {
                half4 t = SAMPLE_TEXTURE2D(_Base, sampler_Base, i.uv); if (_Cut > .01) clip(t.a - _Cut); half3 c = t.rgb * _Tint.rgb * i.c.rgb; float3 n = normalize(i.n); if (!front) n = -n; half r = _Rough;
                if (_HasB > .5) n = DGBump(i.pos, n, i.uv, clamp(SAMPLE_TEXTURE2D(_Bump, sampler_Bump, i.uv).xy * 2 - 1, -.8, .8));
                if (_Snow > .01) { float k = DGn(i.pos.xz * 3.1) * .5 + DGn(i.pos.xz * 11 + i.pos.y * 9) * .5; half a = smoothstep(.45, .75, n.y - .35 + (k - .5) * .5) * _Snow * _DGSnow; c = lerp(c, half3(.405, .44, .51), a); r = lerp(r, .95, a); }
                return DGShade(i.pos, i.cs, n, c, r, _Metal, 0);
            }
            ENDHLSL
        }
        Pass
        {
            Name "ShadowCaster" Tags { "LightMode" = "ShadowCaster" } ColorMask 0 Cull [_Cull]
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"
            float3 _LightDirection;
            VOut V(AIn i) { VOut o = Common1(i); o.cs = TransformWorldToHClip(ApplyShadowBias(o.pos, o.n, _LightDirection)); o.cs = ApplyShadowClamping(o.cs); return o; }
            half4 P(VOut i) : SV_Target { if (_Cut > .01) clip(SAMPLE_TEXTURE2D(_Base, sampler_Base, i.uv).a - _Cut); return 0; }
            ENDHLSL
        }
        Pass
        {
            Name "DepthOnly" Tags { "LightMode" = "DepthOnly" } ColorMask R Cull [_Cull]
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            VOut V(AIn i) { return Common1(i); }
            half4 P(VOut i) : SV_Target { if (_Cut > .01) clip(SAMPLE_TEXTURE2D(_Base, sampler_Base, i.uv).a - _Cut); return i.cs.z; }
            ENDHLSL
        }
    }
}
