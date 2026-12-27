Shader "DG/City"
{
    Properties { _A ("Surfaces", 2DArray) = "" {} _N ("Relief", 2DArray) = "" {} }
    SubShader
    {
        Tags { "RenderPipeline" = "UniversalPipeline" "RenderType" = "Opaque" "Queue" = "Geometry" }
        HLSLINCLUDE
        #pragma target 3.5
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
        #include "DG.hlsl"
        TEXTURE2D_ARRAY(_A); SAMPLER(sampler_A); TEXTURE2D_ARRAY(_N); SAMPLER(sampler_N);
        struct AIn { float4 v : POSITION; float3 n : NORMAL; float2 uv : TEXCOORD0; float4 fx : TEXCOORD1; float4 tn : TEXCOORD2; };
        struct VOut { float4 cs : SV_POSITION; float3 pos : TEXCOORD0; float3 n : TEXCOORD1; float2 uv : TEXCOORD2; nointerpolation float4 f : TEXCOORD3; nointerpolation float3 c : TEXCOORD4; float4 k : TEXCOORD5; };
        VOut Common1(AIn i)
        {
            VOut o = (VOut)0; float4 fx = floor(i.fx * 255 + .5); o.pos = TransformObjectToWorld(i.v.xyz); o.n = TransformObjectToWorldNormal(i.n); o.uv = i.uv;
            o.f = float4(fx.x, fx.y * .005, fmod(fx.z, 16), floor(fx.z / 16)); float3 c = i.tn.rgb; o.c = c * (c * (c * .3053 + .6822) + .0125) * i.tn.a * 4; o.k = i.tn; o.cs = TransformWorldToHClip(o.pos); return o;
        }
        void Holes(VOut i) { int kd = (int)(i.f.z + .5); if (kd == 6 || kd == 11 || kd == 14) clip(SAMPLE_TEXTURE2D_ARRAY(_A, sampler_A, i.uv, i.f.x).a - .45); }
        ENDHLSL
        Pass
        {
            Name "Forward" Tags { "LightMode" = "UniversalForward" }
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile _ _ADDITIONAL_LIGHTS
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            VOut V(AIn i) { return Common1(i); }
            half4 P(VOut i) : SV_Target
            {
                int kd = (int)(i.f.z + .5); float2 w = i.pos.xz; float3 n = normalize(i.n); half3 c, e = 0; half rough = .88, a = 0; half2 b = 0; float s1 = DGn(w * .42), s2 = DGn(w * 1.7 + i.pos.y), s3 = DGn(w * 8.7 + i.pos.y * 7);
                bool road = kd == 12 || (kd == 11 && i.f.w > .5);
                if (kd == 13) { c = half3(.43, .465, .535) * (.86 + .2 * s2 + .1 * s3); rough = 1; b = (half2(s3, DGn(w * 9.1 + 7)) - .5) * .7; }
                else if (kd == 12)
                {
                    float al = i.uv.x * .1; half3 r = SAMPLE_TEXTURE2D_ARRAY(_A, sampler_A, float2(al, i.uv.y / 7.6 + .5), 29 + fmod(abs(floor(al)), 2)).rgb; half4 g = SAMPLE_TEXTURE2D_ARRAY(_A, sampler_A, w * .2, 14); half4 m = SAMPLE_TEXTURE2D_ARRAY(_N, sampler_N, w * .2, 14);
                    c = half3(.064, .068, .077) * (.55 + 5 * dot(g.rgb, .333)) * (.6 + .8 * r.r) * (1 - .55 * r.b); rough = clamp(m.a * 1.06, .4, .95); b = m.xy * 2 - 1;
                    float la = abs(i.uv.y), wh = 1 - smoothstep(.1, .8, min(abs(la - .95), abs(la - 2.55))), ed = smoothstep(2.7, 3.4, la + (s2 - .5));
                    a = _DGSnow * saturate((.16 + .5 * s1 * s2) * (1.1 - .6 * wh) + ed * .8); half wet = (1 - a) * _DGSnow * smoothstep(.5, .75, s1 * .7 + s3 * .3); c *= 1 - .4 * wet; rough = lerp(rough, .16, wet); b *= 1 - .8 * wet;
                    c = lerp(c, half3(.42, .455, .52) * (.9 + .18 * s3), a * .8); rough = lerp(rough, .96, a);
                }
                else
                {
                    half4 t = SAMPLE_TEXTURE2D_ARRAY(_A, sampler_A, i.uv, i.f.x), m = SAMPLE_TEXTURE2D_ARRAY(_N, sampler_N, i.uv, i.f.x); if (kd == 6 || kd == 11 || kd == 14) clip(t.a - .45);
                    c = t.rgb * i.c; rough = clamp(m.a, .24, .97); b = (m.xy * 2 - 1);
                    if (kd == 15) { clip(i.k.a + (s2 - .5) * .8 + (s3 - .5) * .34 - .13); }
                    if (kd != 11 && i.f.w > .5) { float x = w.x + w.y, g = DGn(float2(x * 5.3, i.pos.y * .16)) * .45 + DGn(float2(x * .38, i.pos.y * .33)) * .55; c *= .76 + .36 * smoothstep(.2, .75, g); c *= .74 + .26 * smoothstep(0, 1.1, i.pos.y + s3 * .3); }
                    if ((kd >= 1 && kd <= 3) || kd == 9 || kd == 10)
                    {
                        half gl = t.a, on = (kd == 2 || kd == 3 || kd == 10) ? _DGLit : 0; e = t.rgb * t.rgb * gl * on * 1.5; c = lerp(c, t.rgb * (kd == 3 || kd == 9 ? .1 : kd == 1 ? .55 : .06), gl); rough = lerp(.82, .1, gl); b *= 1 - gl;
                    }
                    else if (kd == 4) { e = t.rgb * t.rgb * i.c * _DGLit * 1.6; rough = .5; } else if (kd == 5) e = t.rgb * i.c * 2.4;
                    if (kd != 14 && n.y > .35 && i.f.y > .01 && kd != 11) { a = saturate((_DGSnow * 1.55 * i.f.y - (.4 + s1 * .2 + s2 * .08) - (s3 - .5) * .06) * 4.2); a = a * a * (3 - 2 * a) * smoothstep(.5, .7, n.y); c = lerp(c, half3(.405, .44, .51) * (.92 + .16 * s3), a); rough = lerp(rough, .96, a); b = lerp(b, (half2(s3, s2) - .5) * .4, a); e *= 1 - a; }
                }
                n = DGBump(i.pos, n, i.uv, clamp(b, -.8, .8)); return DGShade(i.pos, i.cs, n, c, rough, 0, e);
            }
            ENDHLSL
        }
        Pass
        {
            Name "ShadowCaster" Tags { "LightMode" = "ShadowCaster" } ColorMask 0 Cull Off
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"
            float3 _LightDirection;
            VOut V(AIn i) { VOut o = Common1(i); o.cs = TransformWorldToHClip(ApplyShadowBias(o.pos, o.n, _LightDirection)); o.cs = ApplyShadowClamping(o.cs); return o; }
            half4 P(VOut i) : SV_Target { Holes(i); return 0; }
            ENDHLSL
        }
        Pass
        {
            Name "DepthOnly" Tags { "LightMode" = "DepthOnly" } ColorMask R
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            VOut V(AIn i) { return Common1(i); }
            half4 P(VOut i) : SV_Target { Holes(i); return i.cs.z; }
            ENDHLSL
        }
    }
}
