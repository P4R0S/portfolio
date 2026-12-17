import { GlassCard } from '@/components/ui/GlassCard'
import { SectionWrapper } from '@/components/ui/SectionWrapper'
import { GradientText } from '@/components/ui/GradientText'
import { ProfileCard } from '@/components/card/ProfileCard'
import { Cpu, Zap, Target } from 'lucide-react'

const highlights = [
  {
    icon: Cpu,
    title: 'What I Do',
    body: 'I build approximate computing pipelines and hardware-aware ML systems — from FPGA-deployed neural networks to cross-layer circuit synthesis.',
    color: 'text-accent-fg',
  },
  {
    icon: Zap,
    title: 'What Drives Me',
    body: 'Making neural networks smaller and faster without breaking them. Approximate computing lets me trade a little accuracy for a lot of efficiency — and I find that trade fascinating.',
    color: 'text-warm',
  },
  {
    icon: Target,
    title: 'Current Focus',
    body: 'Cross-layer approximate synthesis for FPGA-deployed neural networks — profiling sensitivity, generating approximate neuron variants, and exploring Pareto-optimal area-accuracy trade-offs.',
    color: 'text-fg-2',
  },
]

export function About() {
  return (
    <SectionWrapper id="about">
      <div className="text-center mb-12">
        <p className="text-fg-3 text-xs tracking-widest uppercase mb-2">Get to know me</p>
        <h2 className="font-heading font-bold text-3xl md:text-4xl">
          About <GradientText>Me</GradientText>
        </h2>
      </div>

      {/* The card beside the bio, edge to edge (the bio box stretches to the card's height);
          the highlights run underneath. Stacked below xl, where the bio would be taller than the card. */}
      <div className="grid xl:grid-cols-2 gap-8 items-stretch">
        <ProfileCard className="w-full max-w-xl mx-auto xl:max-w-none" />
        <GlassCard className="p-6 md:px-8 flex flex-col justify-center">
          <h3 className="font-heading font-semibold text-xl text-fg mb-2">
            Graduate Research Assistant · Paderborn University
          </h3>
          <p className="text-fg-2 leading-relaxed text-sm mb-3">
            I&apos;m a computer engineer and research assistant at Paderborn University, focusing on approximate computing, hardware-aware machine learning, and FPGA-based neural network optimization. My research centers on making deep learning deployable on resource-constrained hardware — without sacrificing more accuracy than necessary.
          </p>
          <p className="text-fg-2 leading-relaxed text-sm">
            I build end-to-end pipelines that span the full stack: from quantization-aware training and circuit synthesis to multi-objective design space exploration. When I&apos;m not optimizing circuits, I work on graph neural networks and explainability — understanding not just what models predict, but why.
          </p>
        </GlassCard>
      </div>

      <div className="mt-8 xl:mt-20 grid md:grid-cols-3 gap-4">
        {highlights.map(({ icon: Icon, title, body, color }) => (
          <GlassCard key={title} hover className="p-6">
            <div className={`mb-3 ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h4 className="font-heading font-semibold text-fg mb-1">{title}</h4>
            <p className="text-fg-2 text-sm leading-relaxed">{body}</p>
          </GlassCard>
        ))}
      </div>
    </SectionWrapper>
  )
}
