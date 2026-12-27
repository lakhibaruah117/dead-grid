Shader "DG/Sky"
{
    SubShader
    {
        Tags { "Queue" = "Background" "RenderType" = "Background" "PreviewType" = "Skybox" } Cull Off ZWrite Off
        Pass
        {
            HLSLPROGRAM
            #pragma vertex V
            #pragma fragment P
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "DG.hlsl"
            float4 _DGTop, _DGSun, _DGSunC;
            struct O { float4 cs : SV_POSITION; float3 d : TEXCOORD0; };
            O V(float4 v : POSITION) { O o; o.cs = TransformObjectToHClip(v.xyz); o.d = v.xyz; return o; }
            half4 P(O i) : SV_Target
            {
                float3 d = normalize(i.d); float h = saturate(d.y); half3 c = lerp(_DGFog.rgb, _DGTop.rgb, 1 - exp(-h * 3.2)); float s = saturate(dot(d, _DGSun.xyz)); c += _DGSunC.rgb * (pow(s, 6) * .22 + pow(s, 48) * .5);
                if (d.y > .01) { float2 u = d.xz / (d.y + .16) * 1.3 + _Time.y * .004; float n = DGn(u) * .5 + DGn(u * 2.1 + 3) * .27 + DGn(u * 4.7 + 9) * .15 + DGn(u * 9.3) * .08, k = smoothstep(.42, .72, n) * smoothstep(.01, .16, d.y); c = lerp(c, lerp(_DGFog.rgb, _DGTop.rgb, .25) * (1.18 - .45 * n) + _DGSunC.rgb * pow(s, 4) * .3, k * .75); }
                return half4(c, 1);
            }
            ENDHLSL
        }
    }
}
